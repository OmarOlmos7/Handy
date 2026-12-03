import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FrecuenciaSemanal, Hallazgos, HistogramaTiempoAlumno, Recomendaciones, TopTemas } from "@/components/analiticas-alumno";
import { BarrasH, Columnas, LeyendaDesempeno, Radar } from "@/components/graficas";
import { BotonMisActividades } from "@/components/vista-actividades";
import { Cifra, Seccion, num, tonoPuntaje } from "@/components/tablero";
import { Encabezado, Tarjeta, fechaLarga } from "@/components/ui";
import { YoVsGrupo } from "@/components/yo-vs-grupo";
import { leer } from "@/lib/almacen";
import { frecuenciaAcceso } from "@/lib/accesos";
import { desempenoPorUnidad, hallazgosCurso, recomendacionesAutoestudio, topTemas } from "@/lib/analiticas-alumno";
import { asignaturaDelCurso } from "@/lib/asignaturas";
import { ahoraEnMexico } from "@/lib/asesorias";
import { APROBATORIA } from "@/lib/analiticas";
import { formatoCal } from "@/lib/estadisticas";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { MINIMO_COMPARACION, actividadesVisibles, analiticasAlumnoCurso, pendientesPorEntregar } from "@/lib/portal-alumno";
import { alumnoActual } from "@/lib/sesion";
import { tiempoCurso, tiempoSemana, type DatosTiempoAlumno } from "@/lib/tiempo-plataforma";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.alumno.analiticas.tituloCurso };
}

/** Analíticas del alumno en un curso: solo sus actividades ya evaluadas y liberadas. */
export default async function AnaliticasCursoAlumno({ params }: PageProps<"/alumno/cursos/[id]/analiticas">) {
  const { id } = await params;
  const alumno = await alumnoActual();
  if (!alumno) redirect("/alumno");
  const curso = alumno.cursos.find((c) => c.grupo.id === id);
  if (!curso) notFound();
  const { grupo } = curso;
  const { t, locale } = await textos();
  const ta = t.alumno.analiticas;
  const db = await leer();
  const ahora = new Date();
  const hoy = ahoraEnMexico(ahora).fecha;
  const matricula = curso.alumno.matricula;
  const a = analiticasAlumnoCurso(grupo, db.actividades, db.entregas, matricula, ahora, t.profesor.calculo.sinEtiqueta);
  const nombreCurso = `${grupo.materia} · ${grupo.nombre}`;
  const comparadas = a.evaluadas.filter((x) => x.grupo100 !== null);
  const tm = t.analiticasAlumno;
  // Frecuencia de acceso: visitas a las actividades del curso (del profesor y propias).
  const frecuencia = frecuenciaAcceso((db.accesos ?? []).filter((x) => x.grupoId === grupo.id && x.matricula === matricula), hoy);
  const propias = (db.autoactividades ?? []).filter((x) => x.alumnoId === alumno.id && x.grupoId === grupo.id);
  const items = actividadesVisibles(db.actividades, grupo.id, ahora).map((actividad) => ({
    actividad,
    entrega: db.entregas.find((e) => e.actividadId === actividad.id && e.matricula === matricula),
  }));
  const pendientes = pendientesPorEntregar(items, ahora).length;
  const hallazgos = hallazgosCurso(a, frecuencia, propias, pendientes);
  const { mejores, peores } = topTemas(a.temas, 5);
  const recomendaciones = recomendacionesAutoestudio(a.temas, propias);
  // Tiempo de actividad: por actividad del curso (del profesor y propias) y total en la plataforma.
  const datosTiempo: DatosTiempoAlumno = {
    grupoId: grupo.id,
    matricula,
    alumnoId: alumno.id,
    nombres: [
      ...db.actividades.filter((x) => x.grupoId === grupo.id).map((x) => ({ id: x.id, nombre: x.titulo })),
      ...propias.map((x) => ({ id: x.id, nombre: x.titulo, propia: true })),
    ],
    accesos: db.accesos ?? [],
    tiempos: db.tiempos ?? [],
    plataforma: db.tiempoPlataforma,
  };
  const tiempoDeSemana = tiempoSemana(datosTiempo, hoy);
  const tiempoDelCurso = tiempoCurso(datosTiempo, hoy, grupo.inicio);
  // Radar de desempeño por unidad: todas las unidades del temario del curso.
  const asignatura = asignaturaDelCurso(db, grupo);
  const porUnidad = asignatura ? desempenoPorUnidad(asignatura, db.actividades, a.evaluadas) : [];
  // Radares: por tema, por habilidad o por tipo de actividad (los que tengan 3 ejes o más).
  const radares = [
    { titulo: tm.radar.temas, nota: tm.radar.temasNota, ejes: a.temas.slice(0, 10).map((x) => ({ nombre: x.nombre, valor: x.acierto })) },
    { titulo: tm.radar.habilidades, nota: tm.radar.habilidadesNota, ejes: a.habilidades.slice(0, 10).map((x) => ({ nombre: x.nombre, valor: x.acierto })) },
    { titulo: tm.radar.tipos, nota: tm.radar.tiposNota, ejes: a.porTipo.map((x) => ({ nombre: x.nombre, valor: x.valor })) },
  ].filter((r) => r.ejes.length >= 3);

  return (
    <>
      <Encabezado
        migas={[
          { texto: t.alumno.panel.titulo, href: "/alumno" },
          { texto: nombreCurso, href: `/alumno/cursos/${grupo.id}` },
        ]}
        rutaEtiqueta={t.profesor.comun.ruta}
        titulo={ta.tituloCurso}
        subtitulo={formato(ta.subtituloCurso, { curso: nombreCurso })}
        acciones={<BotonMisActividades grupoId={grupo.id} t={t} />}
      />
      <div className="min-w-0 space-y-6">
        {a.evaluadas.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <Cifra titulo={ta.miPromedio} valor={num(a.promedio!)} detalle={ta.sobre100} />
            <Cifra titulo={ta.mediana} valor={num(a.mediana!)} detalle={ta.deMisCalificaciones} />
            <Cifra
              titulo={ta.promedioGrupo}
              valor={a.promedioGrupo === null ? "—" : num(a.promedioGrupo)}
              detalle={a.promedioGrupo === null ? formato(ta.sinGrupo, { n: MINIMO_COMPARACION }) : ta.sobre100}
            />
            <Cifra titulo={ta.aprobadas} valor={String(a.aprobadas)} detalle={formato(ta.deEvaluadas, { n: a.evaluadas.length, a: APROBATORIA })} />
            <Cifra titulo={ta.entrega} valor={`${a.tasaEntrega}%`} detalle={formato(ta.deEsperadas, { a: a.entregadas, b: a.esperadas })} />
          </div>
        )}

        {/* Lo primero: qué dicen sus datos. */}
        <Seccion titulo={`💡 ${tm.hallazgos.titulo}`} nota={tm.hallazgos.nota}>
          <Hallazgos hallazgos={hallazgos} t={t} />
        </Seccion>

        {a.evaluadas.length === 0 && <Tarjeta className="text-sm text-slate-600">{ta.sinEvaluadas}</Tarjeta>}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {a.evaluadas.length > 0 && (
            <Seccion titulo={radares[0]?.titulo ?? tm.radar.temas} nota={radares[0]?.nota ?? tm.radar.temasNota}>
              {radares[0] ? <Radar ejes={radares[0].ejes} aprobatoria={APROBATORIA} /> : <p className="text-sm text-slate-500">{tm.radar.pocos}</p>}
              {/* Debajo, en la misma tarjeta: el desempeño en todas las unidades del curso. */}
              {porUnidad.length > 0 && (
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h3 className="text-base font-semibold text-slate-900">{tm.radar.unidades}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">{tm.radar.unidadesNota}</p>
                  <div className="mt-4">
                    {porUnidad.length >= 3 ? (
                      <Radar aprobatoria={APROBATORIA} ejes={porUnidad.map((u) => ({ nombre: u.nombre, valor: u.valor ?? 0, sinDato: u.valor === null }))} />
                    ) : (
                      <p className="text-sm text-slate-500">{tm.radar.unidadesPocas}</p>
                    )}
                  </div>
                </div>
              )}
            </Seccion>
          )}
          <Seccion titulo={`📅 ${tm.frecuencia.titulo}`} nota={tm.frecuencia.nota}>
            <FrecuenciaSemanal f={frecuencia} hoy={hoy} t={t} locale={locale} />
          </Seccion>
        </div>

        {a.evaluadas.length > 0 && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Seccion titulo={`🏆 ${tm.top.mejores}`} nota={tm.top.mejoresNota}>
              <TopTemas temas={mejores} vacio={tm.top.ninguno} aprobatoria={APROBATORIA} />
            </Seccion>
            <Seccion titulo={`🎯 ${tm.top.peores}`} nota={tm.top.peoresNota} className={peores.some((x) => x.acierto < APROBATORIA) ? "ring-red-200" : ""}>
              <TopTemas temas={peores} vacio={tm.top.ninguno} aprobatoria={APROBATORIA} />
            </Seccion>
          </div>
        )}

        <Seccion titulo={`✨ ${tm.recomendaciones.titulo}`} nota={tm.recomendaciones.nota}>
          <Recomendaciones lista={recomendaciones} grupoId={grupo.id} hayTemas={a.temas.length > 0} t={t} />
        </Seccion>

        {/* Tiempo de actividad: la semana actual a la izquierda y todo el curso a la derecha. */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Seccion titulo={`⏱️ ${tm.tiempo.semana}`} nota={tm.tiempo.semanaNota}>
            <HistogramaTiempoAlumno h={tiempoDeSemana} t={t} locale={locale} />
          </Seccion>
          <Seccion titulo={`⏳ ${tm.tiempo.curso}`} nota={tm.tiempo.cursoNota}>
            <HistogramaTiempoAlumno h={tiempoDelCurso} t={t} locale={locale} />
          </Seccion>
        </div>

        {a.evaluadas.length > 0 && (
          <>
            <div className="flex justify-end">
              <LeyendaDesempeno aprobatoria={APROBATORIA} />
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Seccion titulo={ta.evolucion} nota={ta.evolucionNota}>
                <Columnas
                  max={100}
                  lineaEn={APROBATORIA}
                  filas={a.evaluadas.map((x) => ({ nombre: x.titulo, valor: x.sobre100, detalle: fechaLarga(x.fecha, locale) }))}
                />
              </Seccion>
              <Seccion titulo={ta.vsGrupo} nota={formato(ta.vsGrupoNota, { n: MINIMO_COMPARACION })}>
                {comparadas.length === 0 ? (
                  <p className="text-sm text-slate-500">{formato(ta.sinGrupo, { n: MINIMO_COMPARACION })}</p>
                ) : (
                  <YoVsGrupo
                    aprobatoria={APROBATORIA}
                    yo={ta.yo}
                    grupo={ta.grupo}
                    filas={comparadas.map((x) => ({ nombre: x.titulo, yo: x.sobre100, grupo: x.grupo100! }))}
                  />
                )}
              </Seccion>
              {/* Los demás radares (habilidad o tipo), si hay datos para ellos. */}
              {radares.slice(1).map((r) => (
                <Seccion key={r.titulo} titulo={r.titulo} nota={r.nota}>
                  <Radar ejes={r.ejes} aprobatoria={APROBATORIA} />
                </Seccion>
              ))}
              <Seccion titulo={ta.temas} nota={ta.temasNota}>
                <BarrasH aprobatoria={APROBATORIA} sufijo="%" filas={a.temas.map((x) => ({ nombre: x.nombre, valor: x.acierto }))} />
              </Seccion>
              <Seccion titulo={ta.porTipo} nota={ta.porTipoNota}>
                <BarrasH
                  aprobatoria={APROBATORIA}
                  filas={a.porTipo.map((x) => ({
                    nombre: x.nombre,
                    valor: x.valor,
                    detalle: formato(x.cantidad === 1 ? t.profesor.comun.actividad1 : t.profesor.comun.actividadN, { n: x.cantidad }),
                  }))}
                />
              </Seccion>
              {a.habilidades.length > 0 && (
                <Seccion titulo={ta.habilidades} nota={ta.habilidadesNota}>
                  <BarrasH aprobatoria={APROBATORIA} sufijo="%" filas={a.habilidades.map((x) => ({ nombre: x.nombre, valor: x.acierto }))} />
                </Seccion>
              )}
            </div>

            <Seccion titulo={t.alumno.cuaderno.titulo}>
              <ul className="divide-y divide-slate-100 text-sm">
                {[...a.evaluadas].reverse().map((x) => (
                  <li key={x.id} className="flex items-center justify-between gap-3 py-2">
                    <Link href={`/alumno/reporte/${x.id}/analiticas`} className="min-w-0 hover:text-tinta-700">
                      <span className="block truncate font-medium text-slate-800">{x.titulo}</span>
                      <span className="block text-xs text-slate-500">{fechaLarga(x.fecha, locale)}</span>
                    </Link>
                    <span className={`shrink-0 font-semibold tabular-nums ${tonoPuntaje(x.sobre100)}`}>
                      {formatoCal(x.calificacion, x.escala)}
                      <span className="text-xs font-normal text-slate-400"> / {x.escala}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Seccion>
          </>
        )}
      </div>
    </>
  );
}

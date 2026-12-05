import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LeyendaAsistencia, PuntoEstado } from "@/components/asistencia";
import { Encabezado, Tarjeta } from "@/components/ui";
import { leer } from "@/lib/almacen";
import { ahoraEnMexico, asuetoDeAgenda } from "@/lib/asesorias";
import { asistenciaDeAlumno, horaTexto, sesionesDelCurso, type EstadoSesionAlumno } from "@/lib/asistencia";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { alumnoActual } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.asistencia.alumno.titulo };
}

/** Estilo de cada sesión según la marca del alumno (verde, amarillo, rojo) o su situación. */
const ESTILO: Record<EstadoSesionAlumno, string> = {
  asistencia: "bg-emerald-50 ring-emerald-300 text-emerald-900",
  retardo: "bg-amber-50 ring-amber-300 text-amber-950",
  falta: "bg-red-50 ring-red-300 text-red-900",
  sinMarca: "bg-white ring-slate-200 text-slate-600",
  sinLista: "bg-white ring-slate-200 text-slate-500",
  proxima: "bg-slate-50 ring-slate-200 text-slate-400",
  asueto: "bg-slate-100 ring-slate-200 text-slate-500",
};

/**
 * Asistencia del alumno en un curso: solo sus propias marcas (nunca las de otros alumnos), sesión
 * por sesión y agrupadas por semana, con sus totales y su % (los retardos cuentan como asistencia).
 */
export default async function AsistenciaAlumno({ params }: PageProps<"/alumno/cursos/[id]/asistencia">) {
  const { id } = await params;
  const alumno = await alumnoActual();
  if (!alumno) redirect("/alumno");
  const curso = alumno.cursos.find((c) => c.grupo.id === id);
  if (!curso) notFound();
  const { grupo } = curso;
  const { t, locale } = await textos();
  const ta = t.asistencia;
  const tq = ta.alumno;
  const db = await leer();
  const { fecha: hoy, minutos } = ahoraEnMexico();
  const agenda = (db.agendas ?? []).find((a) => a.profesorId === grupo.profesorId);
  const registros = (db.asistencias ?? []).filter((r) => r.grupoId === grupo.id);
  const sesiones = sesionesDelCurso(grupo, hoy, registros, (f) => asuetoDeAgenda(agenda, f));
  // Solo se calcula con la matrícula de este alumno: a la vista no llegan las marcas de nadie más.
  const a = asistenciaDeAlumno(grupo, sesiones, registros, curso.alumno.matricula, hoy, minutos);
  const nombreCurso = `${grupo.materia} · ${grupo.nombre}`;
  const conLista = a.conMarca + a.sinMarca;
  const etiqueta = (e: EstadoSesionAlumno) =>
    e === "asistencia" || e === "retardo" || e === "falta" || e === "sinMarca" ? ta.estados[e] : e === "sinLista" ? tq.sinLista : e === "proxima" ? tq.proxima : tq.asueto;

  return (
    <>
      <Encabezado
        migas={[
          { texto: t.alumno.panel.titulo, href: "/alumno" },
          { texto: nombreCurso, href: `/alumno/cursos/${grupo.id}` },
        ]}
        rutaEtiqueta={t.profesor.comun.ruta}
        titulo={tq.titulo}
        subtitulo={formato(tq.subtitulo, { curso: nombreCurso })}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tarjeta className="!p-4">
          <p className="text-xs text-slate-500">{tq.porcentaje}</p>
          <p className={`mt-1 text-3xl font-semibold ${colorPorcentaje(a.porcentaje)}`}>{a.porcentaje === null ? "—" : `${a.porcentaje} %`}</p>
          <p className="mt-1 text-xs text-slate-500">{formato(tq.deSesiones, { n: a.conMarca, total: conLista })}</p>
        </Tarjeta>
        {(["asistencia", "retardo", "falta"] as const).map((e) => (
          <Tarjeta key={e} className="!p-4">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <PuntoEstado estado={e} />
              {ta.estados[e]}
            </p>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-slate-900">{a[e]}</p>
          </Tarjeta>
        ))}
      </div>
      {a.porcentaje !== null && a.porcentaje < 80 && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-900">⚠️ {tq.alerta}</p>}

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-lg font-semibold">{tq.porSemana}</h2>
          <LeyendaAsistencia estados={ta.estados} />
        </div>
        {sesiones.length === 0 ? (
          <Tarjeta className="text-sm text-slate-600">{(grupo.horario ?? []).length ? tq.sinSesiones : tq.sinHorario}</Tarjeta>
        ) : (
          <ol className="space-y-2">
            {a.semanas.map((w) => {
              const actual = w.sesiones.some((s) => s.fecha === hoy) || (w.lunes <= hoy && hoy < sumarSemana(w.lunes));
              return (
                <li key={w.lunes} className={`rounded-xl bg-white p-3 ring-1 sm:flex sm:items-start sm:gap-4 ${actual ? "ring-tinta-300" : "ring-slate-200"}`}>
                  <p className={`mb-2 shrink-0 text-sm font-semibold sm:mb-0 sm:w-24 sm:pt-2 ${actual ? "text-tinta-700" : "text-slate-600"}`}>
                    {formato(tq.semanaSesiones, { n: w.numero })}
                  </p>
                  <ul className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                    {w.sesiones.map((s) => {
                      const esHoy = s.fecha === hoy;
                      const dia = ta.diasCortos[(new Date(`${s.fecha}T12:00:00Z`).getUTCDay() + 6) % 7];
                      const marca = s.estado === "asistencia" || s.estado === "retardo" || s.estado === "falta" ? s.estado : undefined;
                      return (
                        <li
                          key={s.id}
                          title={s.asueto ? formato(ta.curso.asueto, { nombre: s.asueto }) : undefined}
                          className={`rounded-lg px-2.5 py-2 ring-1 ${ESTILO[s.estado]} ${esHoy ? "outline-2 outline-offset-1 outline-tinta-500" : ""}`}
                        >
                          <p className="flex items-center justify-between gap-1 text-sm font-semibold">
                            <span>
                              {dia} {diaMes(s.fecha, locale)}
                            </span>
                            {marca && <PuntoEstado estado={marca} />}
                          </p>
                          <p className="text-xs opacity-80">
                            {horaTexto(s.inicio)}–{horaTexto(s.fin)}
                          </p>
                          <p className="mt-0.5 text-xs font-medium">{esHoy && !marca ? `${tq.hoy} · ${etiqueta(s.estado)}` : etiqueta(s.estado)}</p>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              );
            })}
          </ol>
        )}
        <p className="mt-3 text-xs text-slate-500">{ta.curso.leyenda}</p>
        <p className="mt-1 text-xs text-slate-500">{tq.nota}</p>
      </section>
    </>
  );
}

function sumarSemana(lunes: string) {
  const d = new Date(`${lunes}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 7);
  return d.toISOString().slice(0, 10);
}

function diaMes(fecha: string, locale: string) {
  return new Date(`${fecha}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" });
}

function colorPorcentaje(p: number | null) {
  return p === null ? "text-slate-400" : p < 80 ? "text-error" : p < 90 ? "text-aviso" : "text-acierto";
}

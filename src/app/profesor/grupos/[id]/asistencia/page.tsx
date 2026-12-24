import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AjustesCurso } from "@/components/asesorias";
import {
  BotonTodosEnTabla,
  CeldaAsistencia,
  LeyendaAsistencia,
  ListaFueraHorario,
  MarcaCelda,
  PuntoEstado,
  TablaAsistenciaDesplazable,
} from "@/components/asistencia";
import { BotonLink, Encabezado, Tarjeta } from "@/components/ui";
import { grupoDe } from "@/lib/almacen";
import { ahoraEnMexico, asuetoDeAgenda, duracionTexto } from "@/lib/asesorias";
import { fechaCorta } from "@/lib/asesorias-vista";
import {
  conteoLista,
  estadoSesion,
  horaTexto,
  marcasPorSesion,
  minutosPorSemana,
  periodoAsistencia,
  porcentajeAsistencia,
  registroDe,
  resumenCurso,
  resumenPorAlumno,
  sesionDeHoy,
  sesionEditable,
  semanasDeSesiones,
  sesionesDelCurso,
} from "@/lib/asistencia";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { datosProfesor } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.asistencia.meta };
}

/** Asistencia del curso: horario y tabla tradicional (alumnos × sesiones por semana) con totales por alumno. */
export default async function AsistenciaCurso({ params }: PageProps<"/profesor/grupos/[id]/asistencia">) {
  const { id } = await params;
  const { db } = await datosProfesor();
  const grupo = grupoDe(db, id);
  if (!grupo) notFound();
  const { t, locale } = await textos();
  const ta = t.asistencia;
  const tc = ta.curso;
  const { fecha: hoy, minutos } = ahoraEnMexico();
  const agenda = (db.agendas ?? [])[0];
  const registros = (db.asistencias ?? []).filter((r) => r.grupoId === grupo.id);
  const sesiones = sesionesDelCurso(grupo, hoy, registros, (f) => asuetoDeAgenda(agenda, f));
  const resumen = resumenCurso(grupo, sesiones, registros, hoy, minutos);
  const porAlumno = resumenPorAlumno(grupo, registros, locale);
  const deHoy = sesionDeHoy(sesiones, hoy, minutos);
  const base = `/profesor/grupos/${grupo.id}/asistencia`;
  const semanas = semanasDeSesiones(sesiones);
  const marcas = marcasPorSesion(grupo, sesiones, registros);
  // La tabla abre con la sesión de hoy (o la siguiente) a la vista.
  const enfoque = (sesiones.find((s) => s.fecha >= hoy) ?? sesiones.at(-1))?.id;
  const horario = grupo.horario ?? [];
  const periodo = periodoAsistencia(grupo, hoy);

  return (
    <>
      <Encabezado
        migas={[
          { texto: t.profesor.comun.panel, href: "/profesor" },
          { texto: `${grupo.materia} · ${grupo.nombre}`, href: `/profesor/grupos/${grupo.id}` },
        ]}
        rutaEtiqueta={t.profesor.comun.ruta}
        titulo={`${ta.meta} · ${grupo.materia} · ${grupo.nombre}`}
        subtitulo={tc.subtitulo}
        acciones={
          <>
            {deHoy && <BotonLink href={`${base}/${deHoy.id}?modo=qr`}>📱 {tc.qrHoy}</BotonLink>}
            {deHoy && (
              <BotonLink variante="secundario" href={`${base}/${deHoy.id}`}>
                ✅ {tc.tomarHoy}
              </BotonLink>
            )}
          </>
        }
      />

      <Tarjeta className="relative mb-5 !p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">{tc.horario}</p>
            {horario.length ? (
              <>
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {horario.map((c) => (
                    <li key={`${c.dia}-${c.inicio}`} className="rounded-lg bg-tinta-50 px-2.5 py-1 text-sm font-medium text-tinta-800">
                      {ta.diasCortos[c.dia - 1]} {horaTexto(c.inicio)}–{horaTexto(c.fin)}
                    </li>
                  ))}
                </ul>
                <p className="mt-1.5 text-xs text-slate-500">
                  {grupo.cadaSemanas === 2 ? ta.horario.cada2 : ta.horario.cada1} ·{" "}
                  {formato(ta.horario.resumen, { h: duracionTexto(minutosPorSemana(horario, grupo.cadaSemanas)) })} · {fechaCorta(periodo.desde, locale)} –{" "}
                  {fechaCorta(periodo.hasta, locale)}
                </p>
              </>
            ) : (
              <p className="mt-1 max-w-prose text-sm text-slate-700">{tc.sinHorario}</p>
            )}
            {horario.length > 0 && (!grupo.inicio || !grupo.fin) && <p className="mt-1 text-xs text-aviso">{tc.sinFechas}</p>}
          </div>
          <div className="flex items-center gap-1 text-sm text-tinta-700">
            <span className="hidden sm:inline">{tc.editar}</span>
            <AjustesCurso grupoId={grupo.id} inicio={grupo.inicio} fin={grupo.fin} horario={grupo.horario} cadaSemanas={grupo.cadaSemanas} periodos={grupo.periodos ?? []} />
          </div>
        </div>
      </Tarjeta>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { titulo: tc.promedio, valor: resumen.porcentaje === null ? "—" : `${resumen.porcentaje} %`, clase: "text-acierto" },
          { titulo: tc.listas, valor: `${resumen.tomadas} / ${resumen.pasadas}`, clase: "text-slate-900" },
          { titulo: tc.pendientes, valor: String(resumen.pendientes), clase: resumen.pendientes ? "text-aviso" : "text-slate-900" },
          { titulo: `${tc.retardos} · ${tc.faltas}`, valor: `${resumen.retardos} · ${resumen.faltas}`, clase: "text-slate-900" },
        ].map((x) => (
          <Tarjeta key={x.titulo} className="!p-4">
            <p className="text-xs text-slate-500">{x.titulo}</p>
            <p className={`mt-1 text-2xl font-semibold ${x.clase}`}>{x.valor}</p>
          </Tarjeta>
        ))}
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">{tc.sesiones}</h2>
            <LeyendaAsistencia estados={ta.estados} className="mt-1" />
          </div>
          {sesiones.length > 0 && <p className="max-w-md text-xs text-slate-500 sm:text-right">{tc.ayudaTabla}</p>}
        </div>
        {sesiones.length === 0 ? (
          <p className="rounded-xl bg-white p-4 text-sm text-slate-500 ring-1 ring-slate-200">{horario.length ? tc.sinSesiones : tc.sinHorario}</p>
        ) : (
          <TablaAsistenciaDesplazable>
            <table className="border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="text-xs text-slate-500">
                  <th
                    rowSpan={2}
                    data-columna-fija
                    className="sticky left-0 z-20 min-w-[8.5rem] border-r border-b border-slate-200 bg-slate-50 px-3 py-2 text-left font-medium sm:min-w-[13rem]"
                  >
                    {tc.alumno}
                  </th>
                  {semanas.map((w) => (
                    <th
                      key={w.lunes}
                      colSpan={w.sesiones.length}
                      className="border-b border-l border-slate-200 bg-slate-50 px-2 py-1.5 text-center font-semibold whitespace-nowrap text-slate-600"
                      title={`${fechaCorta(w.lunes, locale)}`}
                    >
                      {formato(tc.semana, { n: w.numero })}
                    </th>
                  ))}
                  <th colSpan={4} className="border-b border-l-2 border-slate-200 bg-slate-50 px-2 py-1.5 text-center font-semibold text-slate-600">
                    {tc.total}
                  </th>
                </tr>
                <tr className="text-xs">
                  {semanas.flatMap((w) =>
                    w.sesiones.map((s, i) => {
                      const estado = estadoSesion(s, hoy, minutos, marcas.has(s.id));
                      const esHoy = s.fecha === hoy;
                      const dia = ta.diasCortos[(new Date(`${s.fecha}T12:00:00Z`).getUTCDay() + 6) % 7];
                      return (
                        <th
                          key={s.id}
                          {...(s.id === enfoque ? { "data-hoy": "" } : {})}
                          className={`border-b border-slate-200 p-0 font-normal ${i === 0 ? "border-l" : ""} ${esHoy ? "semaforo-hoy text-emerald-950" : estado === "asueto" ? "bg-slate-100" : "bg-slate-50"}`}
                        >
                          <Link
                            href={`${base}/${s.id}`}
                            title={`${esHoy ? `${tc.hoyTomar} · ` : ""}${formato(tc.abrirFecha, { fecha: fechaCorta(s.fecha, locale) })} · ${horaTexto(s.inicio)}–${horaTexto(s.fin)}${
                              s.asueto ? ` · ${formato(tc.asueto, { nombre: s.asueto })}` : estado === "pendiente" ? ` · ${tc.pendiente}` : ""
                            }`}
                            className={`flex min-w-[2.75rem] flex-col items-center px-1.5 py-1.5 leading-tight ${esHoy ? "hover:bg-emerald-600/20" : "hover:bg-tinta-50 hover:text-tinta-800"}`}
                          >
                            <span className={`font-semibold ${esHoy ? "text-emerald-950" : "text-slate-700"}`}>{esHoy ? tc.hoy : dia}</span>
                            <span className={`whitespace-nowrap ${esHoy ? "font-semibold text-emerald-950" : "text-slate-500"}`}>{diaMes(s.fecha, locale)}</span>
                            <span className="mt-0.5 h-1.5">
                              {esHoy ? (
                                <span className="semaforo-luz block h-1.5 w-1.5 rounded-full bg-white" />
                              ) : estado === "pendiente" ? (
                                <span className="block h-1.5 w-1.5 rounded-full bg-amber-500" />
                              ) : null}
                            </span>
                          </Link>
                          {esHoy && !s.asueto && porAlumno.length > 0 && <BotonTodosEnTabla grupoId={grupo.id} sesion={s.id} fin={s.fin} />}
                        </th>
                      );
                    }),
                  )}
                  {(["asistencia", "retardo", "falta"] as const).map((e, i) => (
                    <th key={e} title={ta.estados[e]} className={`border-b border-slate-200 bg-slate-50 px-1.5 py-1.5 ${i === 0 ? "border-l-2" : ""}`}>
                      <PuntoEstado estado={e} />
                    </th>
                  ))}
                  <th className="border-b border-slate-200 bg-slate-50 px-2 py-1.5 font-medium text-slate-500">%</th>
                </tr>
              </thead>
              <tbody>
                {porAlumno.length === 0 ? (
                  <tr>
                    <td colSpan={sesiones.length + 5} className="sticky left-0 px-3 py-3 text-slate-500">
                      {tc.sinAlumnos}
                    </td>
                  </tr>
                ) : (
                  porAlumno.map((a) => (
                    <tr key={a.matricula} className="group">
                      <td
                        className="sticky left-0 z-10 max-w-[8.5rem] truncate border-r border-b border-slate-100 border-r-slate-200 bg-white px-3 py-1.5 font-medium text-slate-800 group-hover:bg-slate-50 sm:max-w-[16rem]"
                        title={a.nombre}
                      >
                        {a.nombre}
                      </td>
                      {semanas.flatMap((w) =>
                        w.sesiones.map((s, i) => {
                          const lista = marcas.get(s.id);
                          const estado = estadoSesion(s, hoy, minutos, !!lista);
                          return (
                            <td
                              key={s.id}
                              className={`border-b border-slate-100 px-1 py-1.5 text-center ${i === 0 ? "border-l border-l-slate-200" : ""} ${
                                s.fecha === hoy ? "bg-emerald-50" : estado === "asueto" ? "bg-slate-100" : estado === "pendiente" ? "bg-amber-50/50" : ""
                              } group-hover:bg-slate-50`}
                            >
                              {sesionEditable(s, hoy, !!lista) ? (
                                <CeldaAsistencia
                                  grupoId={grupo.id}
                                  sesion={s.id}
                                  fin={s.fin}
                                  matricula={a.matricula}
                                  estado={lista?.get(a.matricula)}
                                  etiqueta={`${a.nombre} · ${fechaCorta(s.fecha, locale)}`}
                                  hoy={s.fecha === hoy}
                                />
                              ) : lista ? (
                                <MarcaCelda estado={lista.get(a.matricula)} nombres={ta.estados} />
                              ) : null}
                            </td>
                          );
                        }),
                      )}
                      <td className="border-b border-l-2 border-slate-100 border-l-slate-200 px-2 py-1.5 text-center tabular-nums">{a.asistencia}</td>
                      <td className="border-b border-slate-100 px-2 py-1.5 text-center tabular-nums">{a.retardo}</td>
                      <td className="border-b border-slate-100 px-2 py-1.5 text-center tabular-nums">{a.falta}</td>
                      <td className={`border-b border-slate-100 px-2 py-1.5 text-right font-semibold whitespace-nowrap ${colorPorcentaje(a.porcentaje)}`}>
                        {a.porcentaje === null ? "—" : `${a.porcentaje} %`}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {porAlumno.length > 0 && (
                <tfoot className="text-xs">
                  <tr>
                    <th className="sticky left-0 z-10 border-r border-slate-200 bg-slate-50 px-3 py-2 text-left font-medium text-slate-500">{tc.porSesion}</th>
                    {semanas.flatMap((w) =>
                      w.sesiones.map((s, i) => {
                        const reg = marcas.has(s.id) ? registroDe(registros, grupo.id, s.fecha, s.inicio) : undefined;
                        const pct = reg ? porcentajeAsistencia(conteoLista(grupo, reg)) : null;
                        return (
                          <td key={s.id} className={`bg-slate-50 px-1 py-2 text-center font-semibold whitespace-nowrap ${i === 0 ? "border-l border-slate-200" : ""} ${colorPorcentaje(pct)}`}>
                            {pct === null ? "" : `${Math.round(pct)}%`}
                          </td>
                        );
                      }),
                    )}
                    <td colSpan={4} className={`border-l-2 border-slate-200 bg-slate-50 px-2 py-2 text-right font-semibold ${colorPorcentaje(resumen.porcentaje)}`}>
                      {resumen.porcentaje === null ? "—" : `${resumen.porcentaje} %`}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </TablaAsistenciaDesplazable>
        )}
        <p className="mt-2 text-xs text-slate-500">{tc.leyenda}</p>
        <ListaFueraHorario base={base} hoy={hoy} />
      </section>
    </>
  );
}

function diaMes(fecha: string, locale: string) {
  return new Date(`${fecha}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" });
}

function colorPorcentaje(p: number | null) {
  return p === null ? "text-slate-400" : p < 80 ? "text-error" : p < 90 ? "text-aviso" : "text-acierto";
}

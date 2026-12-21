import { estadoEnvio } from "@/lib/periodo";
import { IconoGrafica } from "@/components/iconos";
import { ConFlujo } from "@/components/flujo-actividad";
import { notFound, redirect } from "next/navigation";
import { esCuestionarioContenido, esSoloMaterial } from "@/lib/contenido";
import Link from "next/link";
import { AutoActualizar } from "@/components/auto-actualizar";
import { BorrarEntrega } from "@/components/borrar-entrega";
import { EvaluarTodo } from "@/components/evaluar-todo";
import { ReevaluarActividad } from "@/components/reevaluar-actividad";
import { saldoDe } from "@/lib/cuentas";
import {
  BotonLink,
  Encabezado,
  Insignia,
  InsigniaActividad,
  InsigniaEntrega,
  Tarjeta,
  colorCalificacion,
  fechaLarga,
} from "@/components/ui";
import { actividadDe, entregasDe, estadoActividad, grupoDe } from "@/lib/almacen";
import { evaluandoAhora } from "@/lib/evaluacion";
import { enEsperaDeCreditos } from "@/lib/espera-creditos";
import { datosProfesor } from "@/lib/sesion";
import { calificacion, calificada, escalaDe, formatoCal } from "@/lib/estadisticas";
import { configuracionDe, precisionEvaluacion, usoEvaluacion } from "@/lib/configuracion";
import { fechaHoraLarga, resultadosDisponibles } from "@/lib/resultados";
import { textos } from "@/lib/i18n/servidor";
import { listaParaRubrica } from "@/lib/modalidad";
import { conPuntaje } from "@/lib/modalidad";
import { formato } from "@/lib/i18n/idiomas";
import { leerFiltro, leerOrden, ordenarEntregas } from "@/lib/listas";
import { OrdenLista } from "@/components/orden-lista";
import { CopiarActividad } from "@/components/copiar-elemento";
import { tituloCopia } from "@/lib/copiar";
import { createHash } from "node:crypto";
import { actividadDeVersion } from "@/lib/versiones";
import { esPlataforma } from "@/lib/plataforma";
import { EvaluacionIndividual, NavegacionAlumnos, SelectorVistaEvaluacion, type VistaEvaluacion } from "@/components/evaluacion-individual";

export default async function EntregasActividad({ params, searchParams }: PageProps<"/profesor/actividades/[id]">) {
  const { id } = await params;
  const { db, profesor } = await datosProfesor();
  const actividad = actividadDe(db, id);
  if (!actividad) notFound();
  // Contenido solo para consultar: no hay evaluación; su única vista es el material.
  if (esSoloMaterial(actividad)) redirect(`/profesor/actividades/${id}/hoja`);
  // Cuestionario de contenido: se califica por código al instante (sin modelo de IA que elegir).
  const cuestionario = esCuestionarioContenido(actividad);
  const grupo = grupoDe(db, actividad.grupoId)!;
  const entregas = entregasDe(db, id);
  const recibidas = entregas.filter((e) => e.estado !== "sin_entregar");
  // Con evaluaciones, la vista se queda limpia: sin la columna de pasos del alta.
  const conEvaluaciones = entregas.some((e) => calificada(e));
  const evaluando = entregas.filter((e) => e.estado === "entregada" && evaluandoAhora(e.evaluandoDesde));
  // Detenidas por falta de créditos: se reanudan solas en cuanto el profesor vuelve a tener saldo.
  const enEspera = entregas.filter((e) => enEsperaDeCreditos(e) && !evaluandoAhora(e.evaluandoDesde));
  // Las entregas se evalúan solas; el botón queda para reintentar las que fallaron.
  const porEvaluar = entregas.filter((e) => e.estado === "entregada" && e.imagenes?.length && !evaluandoAhora(e.evaluandoDesde));
  // Entregas que se pueden re-evaluar: ya evaluadas y con sus fotos (las archivadas solo tienen el PDF).
  const reevaluables = entregas.filter((e) => e.estado !== "sin_entregar" && e.resultados.length > 0 && e.imagenes?.length && !evaluandoAhora(e.evaluandoDesde));
  const conf = configuracionDe(profesor.config);
  const { t, locale } = await textos();
  const tc = t.profesor.comun;
  const ta = t.profesor.actividad;
  const nombre = (m: string) => grupo.alumnos.find((a) => a.matricula === m)?.nombre ?? m;
  const busqueda = await searchParams;
  const orden = leerOrden(busqueda.orden);
  const filtro = leerFiltro(busqueda.ver);
  const lista = ordenarEntregas(entregas, nombre, orden, filtro);
  const conteos = { todas: entregas.length, entregadas: recibidas.length, sin_entregar: entregas.length - recibidas.length };
  // Vista individual (un alumno a la vez, por omisión) o la lista general; ambas con el mismo orden y filtro.
  const vista: VistaEvaluacion = busqueda.vista === "lista" ? "lista" : "individual";
  const consulta: Record<string, string> = {};
  if (orden !== "apellido") consulta.orden = orden;
  if (filtro !== "todas") consulta.ver = filtro;
  const hrefAlumno = (m: string, revisar = false) => {
    const p = new URLSearchParams({ ...consulta, alumno: m });
    if (revisar) p.set("revisar", "1");
    return `/profesor/actividades/${id}?${p}`;
  };
  const posicion = Math.max(0, lista.findIndex((e) => e.matricula === busqueda.alumno));
  const actual = lista[posicion];

  return (
    <>
      <Encabezado
        migas={[
          { texto: tc.panel, href: "/profesor" },
          { texto: `${grupo.materia} · ${grupo.nombre}`, href: `/profesor/grupos/${grupo.id}` },
        ]}
        titulo={actividad.titulo}
        subtitulo={
          <span className="flex flex-wrap items-center gap-2">
            {formato(tc.aplicada, { f: fechaLarga(actividad.fechaAplicacion, locale) })}
            <InsigniaActividad estado={estadoActividad(db, actividad)} />
            {actividad.visibleDesde && (
              <Insignia tono="azul">{formato(ta.altaDesde, { f: fechaHoraLarga(actividad.visibleDesde, locale) })}</Insignia>
            )}
            {(actividad.envioDesde || actividad.envioHasta) && (
              <Insignia tono={estadoEnvio(actividad) === "cerrado" ? "rojo" : "azul"}>
                {actividad.envioDesde && actividad.envioHasta
                  ? formato(ta.recepcion, { desde: fechaHoraLarga(actividad.envioDesde, locale), hasta: fechaHoraLarga(actividad.envioHasta, locale) })
                  : actividad.envioHasta
                    ? formato(ta.recepcionHasta, { hasta: fechaHoraLarga(actividad.envioHasta, locale) })
                    : formato(ta.recepcionDesde, { desde: fechaHoraLarga(actividad.envioDesde!, locale) })}
              </Insignia>
            )}
            {actividad.resultadosDesde && (
              <Insignia tono={resultadosDisponibles(actividad) ? "verde" : "ambar"}>
                {formato(ta.resultadosVisibles, { f: fechaHoraLarga(actividad.resultadosDesde, locale) })}
              </Insignia>
            )}
            {actividad.temario && (
              <span className="basis-full text-xs text-slate-500" title={actividad.temario.temas.join(" · ")}>
                📚 {actividad.temario.unidad}
                {actividad.temario.temas.length > 0 && ` · ${actividad.temario.temas.slice(0, 4).join(" · ")}${actividad.temario.temas.length > 4 ? " …" : ""}`}
              </span>
            )}
          </span>
        }
        acciones={
          <>
            <BotonLink href={`/profesor/actividades/${id}/editar`} variante="secundario" title={t.profesor.evaluacionIndividual.reeditarAyuda}>
              ✎ {t.profesor.evaluacionIndividual.reeditar}
            </BotonLink>
            <BotonLink href={`/profesor/actividades/${id}/analiticas`} variante="secundario">
              <IconoGrafica /> {ta.analiticas}
            </BotonLink>
            <BotonLink href={`/profesor/actividades/${id}/hoja`} variante="secundario">
              {tc.hojaQr}
            </BotonLink>
            <CopiarActividad
              actividadId={id}
              grupoId={grupo.id}
              cursoActual={`${grupo.materia} · ${grupo.nombre}`}
              tituloCopia={tituloCopia(actividad.titulo, db.actividades.filter((a) => a.grupoId === grupo.id).map((a) => a.titulo), t.copiar.sufijo)}
              cursos={db.grupos.filter((g) => g.id !== grupo.id && !g.archivado).map((g) => ({ id: g.id, nombre: `${g.materia} · ${g.nombre}` }))}
            />
            {entregas.some((e) => e.resultados.length > 0 && (e.imagenes?.length || e.pdf)) && (
              <a
                href={`/api/pdf/${id}/grupo`}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50"
              >
                {tc.descargarPdfGrupo}
              </a>
            )}
            {actividad.rubricaConfirmada && (
              <EvaluarTodo
                actividadId={id}
                pendientes={porEvaluar.map((e) => ({ matricula: e.matricula, nombre: nombre(e.matricula) }))}
              />
            )}
          </>
        }
      />
      <ConFlujo vista={5} db={db} actividad={actividad} ocultar={conEvaluaciones}>
      <AutoActualizar activo={evaluando.length > 0} />

      {enEspera.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-amber-50 px-4 py-2.5 text-sm text-amber-900 ring-1 ring-amber-200">
          <p>{enEspera.length > 1 ? formato(ta.esperaCreditosN, { n: enEspera.length }) : ta.esperaCreditos1}</p>
          <Link href="/profesor/configuracion#creditos" className="font-medium underline">
            {ta.verCreditos}
          </Link>
        </div>
      )}

      {actividad.rubricaConfirmada && (evaluando.length > 0 || !conEvaluaciones) && (
        <p className="mb-4 rounded-lg bg-tinta-50 px-4 py-2.5 text-sm text-tinta-900">
          {evaluando.length > 0
            ? evaluando.length > 1
              ? formato(ta.evaluandoN, { n: evaluando.length })
              : ta.evaluando1
            : cuestionario
              ? ta.automaticaCuestionario
              : ta.automatica}
        </p>
      )}


      {actividad.rubricaConfirmada && !cuestionario && (
        <ReevaluarActividad
          actividadId={id}
          motor={precisionEvaluacion(actividad, profesor.config).motor}
          esfuerzos={conf.esfuerzos}
          esfuerzoActual={precisionEvaluacion(actividad, profesor.config).esfuerzo}
          general={conf.modelos[usoEvaluacion(actividad)]}
          instrucciones={actividad.instrucciones ?? ""}
          evaluadas={entregas.filter((e) => e.estado !== "sin_entregar" && e.resultados.length > 0).length}
          entregas={reevaluables.map((e) => ({ matricula: e.matricula, nombre: nombre(e.matricula), paginas: e.imagenes?.length ?? 0 }))}
          saldo={saldoDe(db, profesor.id)}
          abiertoInicial={busqueda.reevaluar === "1"}
          conRubricaAnterior={
            actividad.rubricaEditadaEn
              ? entregas.filter((e) => e.estado !== "sin_entregar" && e.resultados.length > 0 && (e.evaluadaEn ?? "") < actividad.rubricaEditadaEn!).length
              : 0
          }
        />
      )}

      {!actividad.rubricaConfirmada && (
        <Tarjeta className="mb-6 border-l-4 border-aviso">
          <p className="font-medium">{listaParaRubrica(actividad) ? ta.confirmaRubrica : ta.faltaSolucion}</p>
          <p className="mt-1 text-sm text-slate-600">
            {listaParaRubrica(actividad)
              ? ta.confirmaTexto
              : ta.faltaTexto}
          </p>
          <BotonLink href={`/profesor/actividades/${id}/${listaParaRubrica(actividad) ? "rubrica" : "solucion"}`} className="mt-3">
            {listaParaRubrica(actividad) ? ta.revisarRubrica : ta.prepararSolucion}
          </BotonLink>
        </Tarjeta>
      )}

      <div className="flex flex-wrap items-end gap-x-8">
        <SelectorVistaEvaluacion vista={vista} consulta={{ ...consulta, ...(typeof busqueda.alumno === "string" ? { alumno: busqueda.alumno } : {}) }} />
        <OrdenLista orden={orden} filtro={filtro} conteos={conteos} conservar={vista === "lista" ? { vista } : {}} />
      </div>
      {vista === "individual" ? (
        !actual ? (
          <Tarjeta>
            <p className="text-center text-sm text-slate-500">{t.profesor.lista.vacio}</p>
          </Tarjeta>
        ) : (
          <>
            <NavegacionAlumnos
              posicion={posicion + 1}
              total={lista.length}
              anteriorHref={posicion > 0 ? hrefAlumno(lista[posicion - 1].matricula) : undefined}
              siguienteHref={posicion < lista.length - 1 ? hrefAlumno(lista[posicion + 1].matricula) : undefined}
              alumnos={lista.map((e) => ({ matricula: e.matricula, nombre: nombre(e.matricula), href: hrefAlumno(e.matricula) }))}
              actual={actual.matricula}
            />
            <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <h2 className="text-lg font-semibold text-slate-900">{nombre(actual.matricula)}</h2>
              <span className="font-mono text-xs text-slate-600">{actual.matricula}</span>
              {actual.estado === "entregada" && evaluandoAhora(actual.evaluandoDesde) ? (
                <Insignia tono="azul">{ta.evaluandoIA}</Insignia>
              ) : enEsperaDeCreditos(actual) ? (
                <Insignia tono="ambar">{ta.esperaInsignia}</Insignia>
              ) : (
                <InsigniaEntrega estado={actual.estado} />
              )}
              {actividad.versiones?.length && actual.estado !== "sin_entregar" ? (
                <Insignia>{formato(t.comun.version, { v: actual.version ?? "A" })}</Insignia>
              ) : null}
              {actual.resultados.filter((r) => r.confianza === "baja").length > 0 && (
                <Insignia tono="ambar">{formato(ta.conBaja, { n: actual.resultados.filter((r) => r.confianza === "baja").length })}</Insignia>
              )}
              <span className="ml-auto flex items-center gap-3">
                {actual.estado !== "sin_entregar" && (
                  <Link
                    href={`/entregar/${id}?m=${encodeURIComponent(actual.matricula)}&n=${encodeURIComponent(nombre(actual.matricula))}`}
                    className="text-xs text-tinta-700 hover:underline"
                  >
                    {tc.reemplazarHojas}
                  </Link>
                )}
                {actual.estado !== "sin_entregar" && <BorrarEntrega actividadId={id} matricula={actual.matricula} nombre={nombre(actual.matricula)} />}
              </span>
              {actual.error && !enEsperaDeCreditos(actual) && <p className="basis-full text-xs text-error">{actual.error}</p>}
            </div>
            {actual.estado === "sin_entregar" ? (
              <Tarjeta className="text-center">
                <p className="text-sm text-slate-600">{t.profesor.evaluacionIndividual.sinEntregar}</p>
                <BotonLink
                  href={`/entregar/${id}?m=${encodeURIComponent(actual.matricula)}&n=${encodeURIComponent(nombre(actual.matricula))}`}
                  variante="secundario"
                  className="mt-3"
                >
                  {tc.subirHojas}
                </BotonLink>
              </Tarjeta>
            ) : actual.resultados.length === 0 ? (
              <Tarjeta className="text-center">
                <p className="text-sm text-slate-600">{t.profesor.evaluacionIndividual.sinEvaluar}</p>
              </Tarjeta>
            ) : (
              <EvaluacionIndividual
                key={`${actual.matricula}-${actual.evaluadaEn ?? ""}`}
                actividad={actividadDeVersion(actividad, actual.version)}
                alumno={grupo.alumnos.find((a) => a.matricula === actual.matricula) ?? { matricula: actual.matricula, nombre: nombre(actual.matricula), correo: "" }}
                entrega={actual}
                grupoTexto={`${grupo.materia} · ${grupo.nombre}`}
                conPdf={Boolean(actual.imagenes?.length || actual.pdf || !esPlataforma(actividad))}
                version={createHash("sha1").update(JSON.stringify([actual.resultados, actual.positivos, actual.mejoras, actual.estado])).digest("hex").slice(0, 12)}
                revisarInicial={busqueda.revisar === "1"}
              />
            )}
          </>
        )
      ) : (
      <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">{tc.alumno}</th>
              <th className="px-4 py-3 font-medium">{tc.matricula}</th>
              <th className="px-4 py-3 font-medium">{tc.estado}</th>
              <th className="px-4 py-3 font-medium">{tc.paginas}</th>
              <th className="px-4 py-3 font-medium">{tc.calificacion}</th>
              <th className="px-4 py-3 font-medium">{ta.revisar}</th>
              <th className="px-4 py-3" />
              <th className="w-12 px-2 py-3">
                <span className="sr-only">{tc.borrarEntrega}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lista.length === 0 && (
              <tr>
                <td colSpan={20} className="px-4 py-6 text-center text-slate-500">
                  {t.profesor.lista.vacio}
                </td>
              </tr>
            )}
            {lista.map((e) => {
              const cal = calificacion(actividad, e);
              const baja = e.resultados.filter((r) => r.confianza === "baja").length;
              const evaluada = calificada(e);
              return (
                <tr key={e.matricula} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium">{nombre(e.matricula)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{e.matricula}</td>
                  <td className="px-4 py-3">
                    {e.estado === "entregada" && evaluandoAhora(e.evaluandoDesde) ? (
                      <Insignia tono="azul">{ta.evaluandoIA}</Insignia>
                    ) : enEsperaDeCreditos(e) ? (
                      <Insignia tono="ambar">{ta.esperaInsignia}</Insignia>
                    ) : (
                      <InsigniaEntrega estado={e.estado} />
                    )}
                    {e.error && !enEsperaDeCreditos(e) && <p className="mt-1 max-w-48 text-xs text-error">{e.error}</p>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{e.paginasRecibidas || "—"}</td>
                  <td className={`px-4 py-3 font-semibold ${evaluada ? colorCalificacion(cal, escalaDe(actividad)) : "text-slate-400"}`}>
                    {!evaluada ? "—" : conPuntaje(actividad) ? `${formatoCal(cal, escalaDe(actividad))} / ${escalaDe(actividad)}` : t.profesor.modalidad.sinPuntaje}
                  </td>
                  <td className="px-4 py-3">
                    {baja > 0 ? <Insignia tono="ambar">{formato(ta.conBaja, { n: baja })}</Insignia> : evaluada ? <span className="text-slate-400">—</span> : null}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {e.resultados.length > 0 ? (
                      <span className="inline-flex items-center gap-3">
                        <Link href={hrefAlumno(e.matricula, true)} className="font-medium text-tinta-700 hover:underline">
                          {ta.revisar}
                        </Link>
                        {(e.imagenes?.length || e.pdf) && (
                          <a
                            href={`/api/pdf/${id}/${encodeURIComponent(e.matricula)}`}
                            target="_blank"
                            className="text-xs text-tinta-700 hover:underline"
                            title={formato(ta.pdfDe, { nombre: nombre(e.matricula) })}
                          >
                            PDF
                          </a>
                        )}
                      </span>
                    ) : (
                      <Link href={`/entregar/${id}?m=${encodeURIComponent(e.matricula)}&n=${encodeURIComponent(nombre(e.matricula))}`} className="text-xs text-tinta-700 hover:underline">
                        {e.estado === "sin_entregar" ? tc.subirHojas : tc.reemplazarHojas}
                      </Link>
                    )}
                  </td>
                  <td className="px-2 py-2 text-right">
                    {e.estado !== "sin_entregar" && <BorrarEntrega actividadId={id} matricula={e.matricula} nombre={nombre(e.matricula)} />}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
      </ConFlujo>
    </>
  );
}

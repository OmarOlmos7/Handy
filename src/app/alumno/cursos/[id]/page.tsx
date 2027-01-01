import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CompaneroDelAlumno } from "@/components/companero-servidor";
import { LineaTiempoCurso } from "@/components/linea-tiempo-curso";
import { BarraUnidades, FilaUnidad, SeleccionUnidades } from "@/components/unidades-curso";
import { PostalActividadAlumno } from "@/components/fila-actividad-alumno";
import { Corredera, EncabezadoCorredera } from "@/components/corredera";
import { PendientesAlumno, PostalVacia, ProximasAlumno } from "@/components/pendientes-alumno";
import { proximasActividades, semanaSiguiente } from "@/lib/proximas-actividades";
import { TablaAutoestudio } from "@/components/tabla-autoestudio";
import { AccesosCursoMovil } from "@/components/herramientas-curso";
import { ActividadesProyecto } from "@/components/actividades-proyecto";
import { BasculanteVista, BotonMisActividades, vistaPedida } from "@/components/vista-actividades";
import { avanceRuta, resumenAlumno, rutaAlumno } from "@/lib/proyectos";
import { ResumenCategoria } from "@/components/resumen-categoria";
import { BotonLink, Encabezado, Tarjeta } from "@/components/ui";
import { leer } from "@/lib/almacen";
import { ahoraEnMexico } from "@/lib/asesorias";
import { asignaturaDelCurso } from "@/lib/asignaturas";
import { avanceDelPeriodo, iconoUnidad, lineaTiempoCurso } from "@/lib/linea-tiempo";
import { colorUnidad } from "@/lib/mapa-temario";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { iconoTipoActividad } from "@/lib/iconos-tipo";
import { actividadesVisibles, categoriasAlumno, pendientesPorEntregar, resumenAvance, seccionesAlumno, unidadesAlumno } from "@/lib/portal-alumno";
import { alumnoActual } from "@/lib/sesion";
import { perfilActivo } from "@/lib/banderas";
import { alumnoEnGrupo } from "@/lib/cuentas";
import { diagnosticoInicial, finesDeCursos } from "@/lib/perfil/diagnostico-inicial";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.alumno.cursos.misCursos };
}

/**
 * Vista "Actividades" del curso del alumno, homologada con la del profesor: el basculante de arriba
 * a la derecha cambia entre las actividades del curso (línea de tiempo, pendientes y actividades por
 * unidad) y las del proyecto (línea de tiempo del proyecto, entregas y rúbricas).
 */
export default async function CursoAlumno({ params, searchParams }: PageProps<"/alumno/cursos/[id]">) {
  const { id } = await params;
  const vista = vistaPedida((await searchParams).vista);
  const alumno = await alumnoActual();
  if (!alumno) redirect("/alumno");
  const curso = alumno.cursos.find((c) => c.grupo.id === id);
  if (!curso) notFound();
  const { grupo, alumno: enCurso } = curso;
  const { t, locale } = await textos();
  const ta = t.autoestudio;
  const tc = t.alumno.cursos;
  const db = await leer();
  const ahora = new Date();
  const actividades = actividadesVisibles(db.actividades, grupo.id, ahora);
  const items = actividades.map((a) => ({ actividad: a, entrega: db.entregas.find((e) => e.actividadId === a.id && e.matricula === enCurso.matricula) }));
  const secciones = seccionesAlumno(items, ahora);
  // Actividades agrupadas por categoría (tipo de actividad), cada una plegable con su resumen.
  const categorias = categoriasAlumno(items, ahora);
  const propias = (db.autoactividades ?? [])
    .filter((a) => a.alumnoId === alumno.id && a.grupoId === grupo.id)
    .sort((a, b) => (b.completadaEn ?? b.creadaEn).localeCompare(a.completadaEn ?? a.creadaEn));
  // Al empezar el curso, el alumno hace su valoración inicial (base de su ruta de aprendizaje).
  const asignatura = asignaturaDelCurso(db, grupo);
  const conTemario = Boolean(asignatura && asignatura.unidades.length > 0);
  const sinValoracion =
    conTemario && !(db.valoraciones ?? []).some((v) => v.alumnoId === alumno.id && v.grupoId === grupo.id && v.asignaturaId === asignatura!.id);
  // Con el perfil de aprendizaje activo, aviso mientras falte algo del diagnóstico inicial.
  const perfil = perfilActivo();
  const cuenta = perfil ? db.cuentasAlumno.find((c) => c.id === alumno.id) : undefined;
  const diagnostico =
    perfil && cuenta
      ? diagnosticoInicial(db, alumno.id, grupo.id, conTemario ? asignatura!.id : undefined, ahora, finesDeCursos(db.grupos.filter((g) => alumnoEnGrupo(g, cuenta))))
      : undefined;
  const evaluadas = secciones.entregadas.filter((x) => x.entrega?.estado === "aprobada").length;
  // Línea de tiempo del curso: las unidades del temario repartidas entre el inicio y el término,
  // con el avance propio del alumno en cada una; debajo, sus actividades agrupadas por unidad.
  const hoy = ahoraEnMexico(ahora).fecha;
  const linea = conTemario ? lineaTiempoCurso(asignatura!.unidades.map((u) => u.nombre), grupo.inicio, grupo.fin, hoy) : null;
  const porUnidad = conTemario ? unidadesAlumno(asignatura!, items, ahora) : null;
  const tu = t.marco.unidades;
  const resumenPropias = resumenAvance(propias.map((a) => (a.estado === "completada" ? "terminada" : a.estado === "evaluando" ? "en_proceso" : "sin_iniciar")));

  // Al entrar se ve solo la unidad vigente (la que se desarrolla hoy), si la hay.
  const vigente = porUnidad ? linea?.findIndex((u) => u.estado === "en_curso") : undefined;

  return (
    <SeleccionUnidades activa={vigente !== undefined && vigente >= 0 ? vigente : undefined}>
      <Encabezado
        migas={[{ texto: t.alumno.panel.titulo, href: "/alumno" }]}
        rutaEtiqueta={t.profesor.comun.ruta}
        titulo={`${grupo.materia} · ${grupo.nombre}`}
        subtitulo={formato(tc.resumen, {
          a: formato(actividades.length === 1 ? tc.actividad1 : tc.actividadN, { n: actividades.length }),
          b: formato(evaluadas === 1 ? tc.evaluadas1 : tc.evaluadasN, { n: evaluadas }),
        })}
        acciones={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <BasculanteVista base={`/alumno/cursos/${grupo.id}`} activa={vista} t={t} />
            <BotonMisActividades grupoId={grupo.id} t={t} />
          </div>
        }
      />
      {/* En el teléfono, los mismos accesos del curso que en la franja izquierda (como el profesor). */}
      <AccesosCursoMovil rol="alumno" grupoId={grupo.id} perfil={perfil} />
      {diagnostico && !diagnostico.completo ? (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_6px_16px_rgba(15,23,42,0.06)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold tracking-[0.12em] text-emerald-800 uppercase">{t.perfil.aviso}</p>
            <p className="mt-1 text-[15px] font-semibold text-slate-900">{t.perfil.avisoTexto}</p>
          </div>
          <BotonLink href={`/alumno/cursos/${grupo.id}/perfil`}>{t.perfil.avisoBoton} →</BotonLink>
        </div>
      ) : sinValoracion && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_6px_16px_rgba(15,23,42,0.06)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold tracking-[0.12em] text-emerald-800 uppercase">{t.ruta.valoracion.titulo}</p>
            <p className="mt-1 text-[15px] font-semibold text-slate-900">{t.ruta.valoracion.aviso}</p>
          </div>
          <BotonLink href={`/alumno/cursos/${grupo.id}/valoracion`}>{t.ruta.valoracion.avisoBoton} →</BotonLink>
        </div>
      )}
      {/* Pascal va en la columna derecha fija, que se abre y se oculta (abierta, oculta la franja izquierda). */}
      <CompaneroDelAlumno db={db} alumno={alumno} grupoId={grupo.id} enColumna />
      {vista === "proyecto" ? (
        <ActividadesProyecto
          vista="alumno"
          hoy={ahoraEnMexico(ahora).fecha}
          t={t}
          locale={locale}
          datos={(db.proyectos ?? [])
            .filter((p) => p.grupoId === grupo.id)
            .map((p) => {
              const r = resumenAlumno(p, db.evaluacionesProyecto ?? [], db.entregasProyecto ?? [], enCurso.matricula);
              const pasos = rutaAlumno(r);
              const tpc = t.marco.proyectoCurso;
              const proyecto = `/alumno/cursos/${grupo.id}/proyecto`;
              return {
                proyecto: p,
                avance: pasos.map((x) => x.avance),
                avanceTotal: avanceRuta(pasos),
                entregas: r.etapas.map((e) =>
                  !e.etapa.conEvidencia && e.estado === "pendiente"
                    ? { texto: tpc.sinEvidencia, listo: false }
                    : { texto: t.proyecto.alumno.estados[e.estado], listo: e.estado !== "pendiente" },
                ),
                entregados: Object.fromEntries(
                  r.etapas.map((e) => [
                    e.etapa.id,
                    [
                      ...(e.entrega?.archivos.length ? [""] : []),
                      ...(e.entrega?.porEntregable ?? []).filter((x) => x.archivos.length).map((x) => x.entregableId),
                    ],
                  ]),
                ),
                abrir: proyecto,
                planner: p.equipos.some((q) => q.matriculas.includes(enCurso.matricula)) ? `${proyecto}/${p.id}/planner` : undefined,
                accion: (etapa: string) => {
                  const e = p.etapas.find((x) => x.id === etapa);
                  return e?.conEvidencia && !e.cerradaEn ? { texto: tpc.entregar, href: `${proyecto}#etapa-${etapa}` } : { texto: tpc.abrir, href: `${proyecto}#etapa-${etapa}` };
                },
              };
            })}
        />
      ) : (
      <>
      {/* Como en la vista del profesor: la línea de tiempo siempre (sin temario, el periodo del curso). */}
      <LineaTiempoCurso
          grupoId={grupo.id}
          inicio={grupo.inicio}
          fin={grupo.fin}
          unidades={linea?.map((u) => ({ ...u, icono: iconoUnidad(u.nombre, u.indice), avance: porUnidad?.[u.indice]?.avance ?? null })) ?? null}
          transcurrido={avanceDelPeriodo(grupo.inicio, grupo.fin, hoy)}
          hoy={hoy}
          hayTemario={conTemario}
          t={t}
          locale={locale}
          conteos={porUnidad && actividades.length > 0 ? asignatura!.unidades.map((_, i) => porUnidad[i]?.resumen.total ?? 0) : undefined}
          vista="alumno"
        />
      {/* Debajo de la línea de tiempo, la vista rápida: lo que puede entregar ya, de lo que vence
          antes a lo más lejano. Al final, las actividades por unidad. */}
      <PendientesAlumno pendientes={pendientesPorEntregar(items, ahora)} ahora={ahora} t={t} locale={locale} />
      <ProximasAlumno proximas={proximasActividades(items, hoy)} {...semanaSiguiente(hoy)} t={t} locale={locale} />
      {actividades.length === 0 ? (
        <Tarjeta className="text-sm text-slate-600">{tc.sinActividadesCurso}</Tarjeta>
      ) : porUnidad ? (
        <div>
          <BarraUnidades nombres={asignatura!.unidades.map((u) => u.nombre)} />
          {/* Una corredera de postales por unidad, en el orden del temario (las actividades van
              ordenadas por tipo). Con una unidad elegida en la línea de tiempo, solo la suya. */}
          {porUnidad.map(({ indice, categorias: deUnidad, resumen }) => {
            const color = indice === null ? null : colorUnidad(indice);
            const tramo = indice === null ? undefined : linea?.[indice];
            const nombre = indice === null ? tu.sinUnidad : asignatura!.unidades[indice].nombre;
            return (
              <FilaUnidad key={indice ?? "sin-unidad"} indice={indice}>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <span
                    aria-hidden
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-black shadow-sm"
                    style={
                      color
                        ? tramo?.estado === "pendiente"
                          ? { background: color.fondo, color: color.nodo }
                          : { background: `linear-gradient(135deg, ${color.borde}, ${color.nodo})`, color: "#fff" }
                        : { background: "#e2e8f0", color: "#475569" }
                    }
                  >
                    {indice === null ? "–" : indice + 1}
                  </span>
                  <h3 className="min-w-0 text-base font-bold text-slate-900">{nombre}</h3>
                  {tramo?.estado === "en_curso" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700">
                      <span className="luz-en-curso h-1.5 w-1.5 rounded-full bg-red-600" aria-hidden />
                      {t.marco.lineaTiempo.enCurso}
                    </span>
                  )}
                  {resumen.total > 0 && <ResumenCategoria resumen={resumen} t={t} />}
                </div>
                <Corredera etiqueta={nombre}>
                  {deUnidad.length === 0 ? (
                    <PostalVacia icono="📭" texto={tu.vaciaAlumno} />
                  ) : (
                    deUnidad.flatMap((cat) =>
                      cat.items.map(({ actividad, entrega }) => (
                        <PostalActividadAlumno key={actividad.id} actividad={actividad} entrega={entrega} ahora={ahora} color={color ?? undefined} />
                      )),
                    )
                  )}
                </Corredera>
              </FilaUnidad>
            );
          })}
        </div>
      ) : (
        <div>
          {/* Sin temario: una corredera de postales por tipo de actividad. */}
          {categorias.map((c) => (
            <section key={c.etiqueta || "-"} className="mb-4">
              <EncabezadoCorredera icono={c.etiqueta ? iconoTipoActividad(c.etiqueta) : "🏷️"} degradado="from-slate-100 to-slate-200" titulo={c.etiqueta || tc.categoriaSinTipo}>
                <ResumenCategoria resumen={c.resumen} t={t} />
              </EncabezadoCorredera>
              <Corredera etiqueta={c.etiqueta || tc.categoriaSinTipo}>
                {c.items.map(({ actividad, entrega }) => (
                  <PostalActividadAlumno key={actividad.id} actividad={actividad} entrega={entrega} ahora={ahora} />
                ))}
              </Corredera>
            </section>
          ))}
        </div>
      )}
      <details className="group mt-3 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3.5 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
          <span aria-hidden className="text-slate-400 transition group-open:rotate-90">▸</span>
          <span className="text-xl" aria-hidden>
            ✨
          </span>
          <h2 className="text-base font-semibold text-slate-900">{tc.autoasignadas}</h2>
          <ResumenCategoria resumen={resumenPropias} t={t} />
        </summary>
        <div className="border-t border-slate-100 p-4">
          <p className="mb-3 text-sm text-slate-500">{ta.tabla.seccionNota}</p>
          <TablaAutoestudio lista={propias.slice(0, 5)} t={t} locale={locale} enlaces />
        </div>
      </details>
      </>
      )}
    </SeleccionUnidades>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AgendaAlumno, MisAsesorias, SelectorCursoAsesorias } from "@/components/asesorias";
import { Encabezado, Tarjeta } from "@/components/ui";
import { leer } from "@/lib/almacen";
import { entregasEnFechas } from "@/lib/agenda-hoy";
import {
  yaEmpezo,
  MAX_PENDIENTES_ALUMNO,
  ahoraEnMexico,
  asuetoDeAgenda,
  asesoriasDelCurso,
  duracionTexto,
  fechaValida,
  fechasSemana,
  lunesDe,
  resumenAsesorias,
  semanaParaAlumno,
  sumarDias,
} from "@/lib/asesorias";
import { vistaAsesoria } from "@/lib/asesorias-vista";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { actividadesVisibles } from "@/lib/portal-alumno";
import { alumnoActual } from "@/lib/sesion";

/** Valor del basculante para ver las asesorías de todos los cursos. */
const TODAS = "todas";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.tableroAlumno.asesorias.titulo };
}

/**
 * Asesorías del alumno en todos sus cursos (herramienta del tablero general): elige un curso para ver
 * los horarios libres de su profesor y pedir una; abajo, todas sus asesorías con el curso de cada una.
 */
export default async function AsesoriasGenerales({ searchParams }: PageProps<"/alumno/asesorias">) {
  const alumno = await alumnoActual();
  if (!alumno) redirect("/alumno");
  const { t, locale } = await textos();
  const ta = t.asesorias;
  const tt = t.tableroAlumno.asesorias;
  const q = await searchParams;
  const db = await leer();
  const ahora = new Date();
  const hoy = ahoraEnMexico(ahora).fecha;
  const asesorias = db.asesorias ?? [];
  // Los cursos que el alumno archivó no se ofrecen (igual que en su tablero).
  const archivados = db.cuentasAlumno.find((c) => c.id === alumno.id)?.archivados ?? {};
  const activos = alumno.cursos.filter(({ grupo }) => !archivados[grupo.id]);
  const cursos = activos.length ? activos : alumno.cursos;
  const resumenes = cursos.map((c) => ({
    ...c,
    r: resumenAsesorias(asesorias, c.grupo, c.alumno.matricula, ahora),
  }));
  // Menú: programar (alta), cancelar (baja) o cambiar el horario de una asesoría.
  const modo = q.modo === "baja" || q.modo === "cambio" ? q.modo : "alta";
  const mover =
    modo === "cambio" && typeof q.cambiar === "string"
      ? asesorias.find(
          (a) => a.id === q.cambiar && a.estado === "agendada" && !yaEmpezo(a, ahora) && cursos.some((c) => c.grupo.id === a.grupoId && c.alumno.matricula === a.matricula),
        )
      : undefined;
  // Curso elegido en el basculante: "todas" (con varios cursos, por omisión) o uno en particular.
  const pedido = mover?.grupoId ?? (typeof q.curso === "string" ? q.curso : undefined);
  const seleccion = cursos.length === 1 ? cursos[0].grupo.id : pedido && cursos.some((c) => c.grupo.id === pedido) ? pedido : TODAS;
  const elegido = cursos.find((c) => c.grupo.id === seleccion);
  const enSeleccion = seleccion === TODAS ? resumenes : resumenes.filter((c) => c.grupo.id === seleccion);
  const mias = cursos
    .flatMap(({ grupo, alumno: enCurso }) =>
      asesoriasDelCurso(asesorias, grupo.id, enCurso.matricula).map((a) => ({
        a,
        grupo,
      })),
    )
    .sort((x, y) => x.a.fecha.localeCompare(y.a.fecha) || x.a.inicio - y.a.inicio)
    .map(({ a, grupo }) => vistaAsesoria(a, { grupo, locale, paraProfesor: false }, ahora));
  const delaSeleccion = seleccion === TODAS ? mias : mias.filter((a) => a.grupoId === seleccion);
  const categorias = {
    proximas: delaSeleccion.filter((a) => !a.pasada && a.estado === "agendada"),
    realizadas: delaSeleccion.filter((a) => a.estado === "realizada").reverse(),
    total: [...delaSeleccion].reverse(),
  };
  const ver: keyof typeof categorias = q.ver === "realizadas" || q.ver === "total" ? q.ver : "proximas";
  const minutos = enSeleccion.reduce((s, x) => s + x.r.minutos, 0);
  // Cursos en los que el alumno ha pedido al menos una asesoría.
  const cursosConAsesoria = new Set(delaSeleccion.map((a) => a.grupoId)).size;

  const encabezado = (
    <Encabezado migas={[{ texto: t.alumno.panel.titulo, href: "/alumno" }]} rutaEtiqueta={t.profesor.comun.ruta} titulo={`🙋 ${tt.titulo}`} subtitulo={tt.subtitulo} />
  );
  if (!cursos.length) {
    return (
      <>
        {encabezado}
        <Tarjeta className="text-sm text-slate-600">{tt.sinCursos}</Tarjeta>
      </>
    );
  }

  const semanaHoy = lunesDe(hoy);
  const semana = lunesDe(fechaValida(q.semana) ?? hoy);
  const fechas = fechasSemana(semana);
  const nombre = (g: { materia: string; nombre: string }) => `${g.materia} · ${g.nombre}`;
  const vistaMover = mover && elegido ? vistaAsesoria(mover, { grupo: elegido.grupo, locale, paraProfesor: false }, ahora) : undefined;
  const pestanas = [
    { modo: "alta", icono: "➕", texto: tt.menu.alta },
    { modo: "baja", icono: "✖️", texto: tt.menu.baja },
    { modo: "cambio", icono: "🔁", texto: tt.menu.cambio },
  ] as const;
  const base = modo === "alta" ? "/alumno/asesorias?" : `/alumno/asesorias?modo=${modo}&`;
  const conVer = ver === "proximas" ? "" : `ver=${ver}&`;

  // Horario del profesor del curso elegido (con "Todas" se pide elegir un curso).
  let agendaCurso: ReactNode = <Tarjeta className="text-sm text-slate-600">{tt.eligeCursoAgenda}</Tarjeta>;
  if (elegido) {
    const { grupo, alumno: enCurso } = elegido;
    const agenda = (db.agendas ?? []).find((a) => a.profesorId === grupo.profesorId);
    // Al cambiar una asesoría, su hora actual se ve libre (se puede mover junto a ella).
    const franjas = semanaParaAlumno(
      {
        agenda,
        asesorias: mover ? asesorias.filter((a) => a.id !== mover.id) : asesorias,
        grupo,
        matricula: enCurso.matricula,
      },
      fechas,
      ahora,
    );
    const asuetos = Object.fromEntries(fechas.flatMap((f) => (asuetoDeAgenda(agenda, f) ? [[f, asuetoDeAgenda(agenda, f)!]] : [])));
    const entregas = entregasEnFechas(actividadesVisibles(db.actividades, grupo.id, ahora), [grupo], fechas);
    const sinAgenda = !agenda?.bloques.some((b) => b.tipo === "asesoria");
    agendaCurso = (
      <div className="gap-6 lg:flex lg:items-start">
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex justify-end">
            <Link href={`/alumno/cursos/${grupo.id}/asesorias`} className="text-sm text-tinta-700 hover:underline">
              {tt.verCurso} →
            </Link>
          </div>
          <AgendaAlumno
            key={grupo.id}
            grupoId={grupo.id}
            semana={semana}
            fechas={fechas}
            hoy={hoy}
            franjas={franjas}
            rutaBase={mover ? `/alumno/asesorias?modo=cambio&curso=${grupo.id}&cambiar=${mover.id}&` : `/alumno/asesorias?${conVer}curso=${grupo.id}&`}
            cambio={
              mover
                ? {
                    id: mover.id,
                    tema: mover.tema,
                    duracion: mover.duracion,
                    alTerminar: `/alumno/asesorias?curso=${grupo.id}&cambiada=1`,
                  }
                : undefined
            }
            anterior={sumarDias(semana, -7)}
            siguiente={sumarDias(semana, 7)}
            actual={semanaHoy}
            sinAgenda={sinAgenda}
            asuetos={asuetos}
            entregas={entregas}
            destinoSolicitud="zona-solicitud"
          />
          <p className="mt-3 text-xs text-slate-500">{formato(ta.alumno.limite, { n: MAX_PENDIENTES_ALUMNO })}</p>
        </div>
        <div id="zona-solicitud" className="mt-5 empty:hidden lg:mt-0 lg:w-[22rem] lg:shrink-0" />
      </div>
    );
  }

  const metrica = (clave: keyof typeof categorias | null, titulo: string, valor: string, color: string, ayuda?: string) => {
    const contenido = (
      <>
        <p className="text-xs text-slate-500">{titulo}</p>
        <p className={`mt-1 text-2xl font-semibold ${color}`}>{valor}</p>
        {ayuda && <p className="mt-0.5 text-[11px] text-slate-400">{ayuda}</p>}
      </>
    );
    if (!clave) return <Tarjeta className="!p-4">{contenido}</Tarjeta>;
    const activa = modo === "alta" && !mover && ver === clave;
    return (
      <Link
        href={`/alumno/asesorias?${clave === "proximas" ? "" : `ver=${clave}&`}curso=${seleccion}#mis-asesorias`}
        aria-current={activa ? "true" : undefined}
        title={formato(tt.verCategoria, { categoria: titulo })}
        className={`block rounded-xl bg-white p-4 shadow-sm ring-1 transition hover:-translate-y-0.5 hover:shadow-md ${activa ? "ring-2 ring-tinta-600" : "ring-slate-200 hover:ring-tinta-300"}`}
      >
        {contenido}
        <span className={`mt-1 inline-block text-[11px] font-medium ${activa ? "text-tinta-700" : "text-slate-400"}`}>{activa ? "▼" : "▸"}</span>
      </Link>
    );
  };
  const selector = !mover && (
    <SelectorCursoAsesorias
      etiqueta={tt.elegirCurso}
      ruta={`${base}${modo === "alta" ? conVer : ""}`}
      valor={seleccion}
      opciones={[...(cursos.length > 1 ? [{ valor: TODAS, texto: tt.todosCursos }] : []), ...resumenes.map(({ grupo: g }) => ({ valor: g.id, texto: nombre(g) }))]}
    />
  );

  return (
    <>
      {encabezado}
      {q.cambiada === "1" && (
        <p role="status" className="mb-4 rounded-lg bg-acierto-suave px-3 py-2 text-sm text-acierto">
          {t.asesorias.alumno.cambiada}
        </p>
      )}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {metrica("proximas", tt.proximas, String(categorias.proximas.length), "text-tinta-700")}
        {metrica("realizadas", tt.realizadas, String(categorias.realizadas.length), "text-acierto")}
        {metrica(null, tt.tiempo, duracionTexto(minutos), "text-slate-900")}
        {metrica(null, tt.cursos, String(cursosConAsesoria), "text-slate-900", tt.cursosAyuda)}
        {metrica("total", tt.total, String(categorias.total.length), "text-slate-900")}
      </div>

      <nav aria-label={tt.menu.titulo} className="mb-5 inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
        {pestanas.map((p) => (
          <Link
            key={p.modo}
            href={p.modo === "alta" ? `/alumno/asesorias?curso=${seleccion}` : `/alumno/asesorias?modo=${p.modo}&curso=${seleccion}`}
            aria-current={modo === p.modo ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${modo === p.modo ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
          >
            <span aria-hidden>{p.icono}</span> {p.texto}
          </Link>
        ))}
      </nav>

      {modo !== "alta" && !mover ? (
        <section className="max-w-3xl">
          <div className="mb-4">{selector}</div>
          <p className="mb-3 text-sm text-slate-600">{modo === "baja" ? tt.menu.bajaNota : tt.menu.cambioNota}</p>
          {categorias.proximas.length ? (
            <MisAsesorias asesorias={categorias.proximas} mostrarCurso={!elegido} />
          ) : (
            <Tarjeta className="text-sm text-slate-600">
              {tt.menu.sinProximas}{" "}
              <Link href={`/alumno/asesorias?curso=${seleccion}`} className="font-medium text-tinta-700 hover:underline">
                {tt.menu.alta} →
              </Link>
            </Tarjeta>
          )}
        </section>
      ) : (
        <>
          {vistaMover && (
            <div className="mb-5 flex flex-col gap-2 rounded-xl bg-tinta-50 px-4 py-3 text-sm text-tinta-800 ring-1 ring-tinta-200 sm:flex-row sm:items-center sm:justify-between">
              <p>
                🔁{" "}
                {formato(tt.menu.cambiando, {
                  dia: vistaMover.dia,
                  hora: vistaMover.horario,
                  tema: vistaMover.tema,
                })}
              </p>
              <Link href={`/alumno/asesorias?modo=cambio&curso=${seleccion}`} className="shrink-0 font-medium text-tinta-700 hover:underline">
                ✕ {tt.menu.noCambiar}
              </Link>
            </div>
          )}
          {!mover && (
            <section id="mis-asesorias" className="mb-8 scroll-mt-24">
              <div className="mb-4">{selector}</div>
              <h2 className="mb-3 text-lg font-semibold">
                {ver === "proximas" ? tt.proximas : ver === "realizadas" ? tt.realizadas : tt.total}
                {elegido ? ` · ${nombre(elegido.grupo)}` : ""} <span className="text-sm font-normal text-slate-500">({categorias[ver].length})</span>
              </h2>
              <MisAsesorias key={`${seleccion}-${ver}`} asesorias={categorias[ver]} mostrarCurso={!elegido} rejilla vacio={tt.ningunaCategoria} />
            </section>
          )}

          <section>
            <h2 className="mb-3 text-lg font-semibold">{elegido ? formato(tt.disponibleCurso, { curso: nombre(elegido.grupo) }) : tt.disponible}</h2>
            {agendaCurso}
          </section>
        </>
      )}
    </>
  );
}

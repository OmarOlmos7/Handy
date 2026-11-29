import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AgendaAlumno, MisAsesorias } from "@/components/asesorias";
import { Encabezado, Tarjeta } from "@/components/ui";
import { leer } from "@/lib/almacen";
import { entregasEnFechas } from "@/lib/agenda-hoy";
import { yaEmpezo, MAX_PENDIENTES_ALUMNO, ahoraEnMexico, asuetoDeAgenda, asesoriasDelCurso, duracionTexto, fechaValida, fechasSemana, lunesDe, resumenAsesorias, semanaParaAlumno, sumarDias } from "@/lib/asesorias";
import { vistaAsesoria } from "@/lib/asesorias-vista";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { actividadesVisibles } from "@/lib/portal-alumno";
import { alumnoActual } from "@/lib/sesion";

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
  const resumenes = cursos.map((c) => ({ ...c, r: resumenAsesorias(asesorias, c.grupo, c.alumno.matricula, ahora) }));
  const total = resumenes.reduce((s, x) => ({ realizadas: s.realizadas + x.r.realizadas, minutos: s.minutos + x.r.minutos, proximas: s.proximas + x.r.proximas }), { realizadas: 0, minutos: 0, proximas: 0 });
  // Menú: programar (alta), cancelar (baja) o cambiar el horario de una asesoría.
  const modo = q.modo === "baja" || q.modo === "cambio" ? q.modo : "alta";
  const mover =
    modo === "cambio" && typeof q.cambiar === "string"
      ? asesorias.find((a) => a.id === q.cambiar && a.estado === "agendada" && !yaEmpezo(a, ahora) && cursos.some((c) => c.grupo.id === a.grupoId && c.alumno.matricula === a.matricula))
      : undefined;
  const elegido = cursos.find((c) => c.grupo.id === (mover?.grupoId ?? q.curso)) ?? cursos[0];
  const mias = cursos
    .flatMap(({ grupo, alumno: enCurso }) => asesoriasDelCurso(asesorias, grupo.id, enCurso.matricula).map((a) => ({ a, grupo })))
    .sort((x, y) => x.a.fecha.localeCompare(y.a.fecha) || x.a.inicio - y.a.inicio)
    .map(({ a, grupo }) => vistaAsesoria(a, { grupo, locale, paraProfesor: false }, ahora));

  const encabezado = <Encabezado migas={[{ texto: t.alumno.panel.titulo, href: "/alumno" }]} rutaEtiqueta={t.profesor.comun.ruta} titulo={`🙋 ${tt.titulo}`} subtitulo={tt.subtitulo} />;
  if (!elegido) {
    return (
      <>
        {encabezado}
        <Tarjeta className="text-sm text-slate-600">{tt.sinCursos}</Tarjeta>
      </>
    );
  }

  const { grupo, alumno: enCurso } = elegido;
  const semanaHoy = lunesDe(hoy);
  const semana = lunesDe(fechaValida(q.semana) ?? hoy);
  const fechas = fechasSemana(semana);
  const agenda = (db.agendas ?? []).find((a) => a.profesorId === grupo.profesorId);
  // Al cambiar una asesoría, su hora actual se ve libre (se puede mover junto a ella).
  const franjas = semanaParaAlumno({ agenda, asesorias: mover ? asesorias.filter((a) => a.id !== mover.id) : asesorias, grupo, matricula: enCurso.matricula }, fechas, ahora);
  const asuetos = Object.fromEntries(fechas.flatMap((f) => (asuetoDeAgenda(agenda, f) ? [[f, asuetoDeAgenda(agenda, f)!]] : [])));
  const entregas = entregasEnFechas(actividadesVisibles(db.actividades, grupo.id, ahora), [grupo], fechas);
  const sinAgenda = !agenda?.bloques.some((b) => b.tipo === "asesoria");
  const nombre = (g: typeof grupo) => `${g.materia} · ${g.nombre}`;
  const proximas = mias.filter((a) => !a.pasada && a.estado === "agendada");
  const vistaMover = mover ? vistaAsesoria(mover, { grupo, locale, paraProfesor: false }, ahora) : undefined;
  const pestanas = [
    { modo: "alta", icono: "➕", texto: tt.menu.alta },
    { modo: "baja", icono: "✖️", texto: tt.menu.baja },
    { modo: "cambio", icono: "🔁", texto: tt.menu.cambio },
  ] as const;
  const base = modo === "alta" ? "/alumno/asesorias?" : `/alumno/asesorias?modo=${modo}&`;
  const rutaCurso = (g: string) => `${base}curso=${g}`;

  return (
    <>
      {encabezado}
      {q.cambiada === "1" && (
        <p role="status" className="mb-4 rounded-lg bg-acierto-suave px-3 py-2 text-sm text-acierto">
          {t.asesorias.alumno.cambiada}
        </p>
      )}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tarjeta className="!p-4">
          <p className="text-xs text-slate-500">{tt.proximas}</p>
          <p className="mt-1 text-2xl font-semibold text-tinta-700">{total.proximas}</p>
        </Tarjeta>
        <Tarjeta className="!p-4">
          <p className="text-xs text-slate-500">{tt.realizadas}</p>
          <p className="mt-1 text-2xl font-semibold text-acierto">{total.realizadas}</p>
        </Tarjeta>
        <Tarjeta className="!p-4">
          <p className="text-xs text-slate-500">{tt.tiempo}</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{duracionTexto(total.minutos)}</p>
        </Tarjeta>
        <Tarjeta className="!p-4">
          <p className="text-xs text-slate-500">{tt.cursos}</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{cursos.length}</p>
        </Tarjeta>
      </div>

      <nav aria-label={tt.menu.titulo} className="mb-5 inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
        {pestanas.map((p) => (
          <Link
            key={p.modo}
            href={p.modo === "alta" ? `/alumno/asesorias?curso=${grupo.id}` : `/alumno/asesorias?modo=${p.modo}&curso=${grupo.id}`}
            aria-current={modo === p.modo ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${modo === p.modo ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
          >
            <span aria-hidden>{p.icono}</span> {p.texto}
          </Link>
        ))}
      </nav>

      {modo !== "alta" && !mover ? (
        <section className="max-w-3xl">
          <p className="mb-3 text-sm text-slate-600">{modo === "baja" ? tt.menu.bajaNota : tt.menu.cambioNota}</p>
          {proximas.length ? (
            <MisAsesorias asesorias={proximas} mostrarCurso />
          ) : (
            <Tarjeta className="text-sm text-slate-600">
              {tt.menu.sinProximas}{" "}
              <Link href={`/alumno/asesorias?curso=${grupo.id}`} className="font-medium text-tinta-700 hover:underline">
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
            🔁 {formato(tt.menu.cambiando, { dia: vistaMover.dia, hora: vistaMover.horario, tema: vistaMover.tema })}
          </p>
          <Link href={`/alumno/asesorias?modo=cambio&curso=${grupo.id}`} className="shrink-0 font-medium text-tinta-700 hover:underline">
            ✕ {tt.menu.noCambiar}
          </Link>
        </div>
      )}
      {!mover && (
      <nav aria-label={tt.elegirCurso} className="mb-5">
        <p className="mb-2 text-xs font-medium tracking-wide text-slate-500 uppercase">{tt.elegirCurso}</p>
        <ul className="flex flex-wrap gap-2">
          {resumenes.map(({ grupo: g, r }) => {
            const activo = g.id === grupo.id;
            return (
              <li key={g.id}>
                <Link
                  href={rutaCurso(g.id)}
                  aria-current={activo ? "page" : undefined}
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm ring-1 transition ${activo ? "bg-tinta-600 font-semibold text-white ring-tinta-600" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50"}`}
                >
                  {nombre(g)}
                  {r.proximas > 0 && (
                    <span className={`rounded-full px-1.5 text-xs font-semibold ${activo ? "bg-white/20 text-white" : "bg-tinta-50 text-tinta-700"}`} title={formato(tt.proximasCurso, { n: r.proximas })}>
                      {r.proximas}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">{formato(tt.horariosDe, { curso: nombre(grupo) })}</h2>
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
            rutaBase={mover ? `/alumno/asesorias?modo=cambio&curso=${grupo.id}&cambiar=${mover.id}&` : `/alumno/asesorias?curso=${grupo.id}&`}
            cambio={mover ? { id: mover.id, tema: mover.tema, duracion: mover.duracion, alTerminar: `/alumno/asesorias?curso=${grupo.id}&cambiada=1` } : undefined}
            anterior={sumarDias(semana, -7)}
            siguiente={sumarDias(semana, 7)}
            actual={semanaHoy}
            sinAgenda={sinAgenda}
            asuetos={asuetos}
            entregas={entregas}
            destinoSolicitud="zona-solicitud"
          />
          <p className="mt-3 text-xs text-slate-500">{formato(ta.alumno.limite, { n: MAX_PENDIENTES_ALUMNO })}</p>
        </section>
        <section>
          <h2 className="mb-3 text-lg font-semibold">{tt.todas}</h2>
          <MisAsesorias asesorias={mias} mostrarCurso ranura={<div id="zona-solicitud" className="empty:hidden" />} />
        </section>
      </div>
      </>
      )}
    </>
  );
}

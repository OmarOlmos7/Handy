import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { AgendaSemanal, type CitaAgenda } from "@/components/agenda-semanal";
import { CalendarioGeneral } from "@/components/calendario-general";
import { FichaAsesoriaProfesor } from "@/components/asesorias";
import { MarcarCalendarioVisto, PanelEvento } from "@/components/panel-evento";
import { leer } from "@/lib/almacen";
import { asesoriasNuevas, cursosInvitables, invitacionesNuevas, itemsDeEventos, vistaEvento, type PersonaCalendario } from "@/lib/eventos-calendario";
import { Encabezado, Tarjeta } from "@/components/ui";
import { activa, ahoraEnMexico, celdasDeBloques, duracionTexto, fechaValida, fechasSemana, lunesDe, minutosDisponibles, sumarDias, yaPaso } from "@/lib/asesorias";
import { diaHabil, entregasEnFechas, hoyProfesor, mesVecino, semanasDelMes } from "@/lib/agenda-hoy";
import { paisDeAsuetos } from "@/lib/asuetos";
import { vistaAsesoria } from "@/lib/asesorias-vista";
import { paisDeIp } from "@/lib/clima-servidor";
import { formato } from "@/lib/i18n/idiomas";
import { ipDeCabeceras, textos } from "@/lib/i18n/servidor";
import { datosProfesor, requerirProfesor } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.asesorias.agenda };
}

/**
 * Agenda semanal del profesor (lunes a viernes, 7:00 a 18:00): marca clases, comida, proyectos y
 * reuniones como no disponibles y las franjas de asesoría; ve las asesorías que agendaron sus alumnos.
 * Con ?curso= se abre desde la tarjeta de un curso y resalta sus asesorías.
 */
export default async function AgendaProfesor({ searchParams }: PageProps<"/profesor/agenda">) {
  const { db } = await datosProfesor();
  const profesor = await requerirProfesor();
  const { t, locale } = await textos();
  const ta = t.asesorias;
  const tp = ta.profesor;
  const q = await searchParams;
  const ahora = new Date();
  const hoy = ahoraEnMexico(ahora).fecha;
  const actual = lunesDe(hoy);
  const semana = lunesDe(fechaValida(q.semana) ?? hoy);
  const fechas = fechasSemana(semana);
  const curso = typeof q.curso === "string" ? db.grupos.find((g) => g.id === q.curso) : undefined;
  const agenda = (db.agendas ?? [])[0];
  const bloques = agenda?.bloques ?? [];
  const enSemana = new Set(fechas);
  const asesorias = (db.asesorias ?? []).filter((a) => enSemana.has(a.fecha));
  const grupoDe = (id: string) => db.grupos.find((g) => g.id === id);
  const citas: CitaAgenda[] = asesorias.filter(activa).map((a) => {
    const g = grupoDe(a.grupoId);
    return {
      id: a.id,
      fecha: a.fecha,
      inicio: a.inicio,
      duracion: a.duracion,
      alumno: g?.alumnos.find((x) => x.matricula === a.matricula)?.nombre ?? a.matricula,
      curso: g ? `${g.materia} · ${g.nombre}` : "",
      resaltar: !curso || a.grupoId === curso.id,
    };
  });
  const activos = db.grupos.filter((g) => !g.archivado);
  // Asuetos del país elegido por el profesor; si aún no elige, el de su conexión (México si no se sabe).
  const pais = agenda?.pais ?? (await paisDeIp(ipDeCabeceras(await headers())));
  const agendaVista = agenda && { ...agenda, pais };
  const entregas = entregasEnFechas(db.actividades, curso ? [curso] : activos, fechas, profesor.config?.coloresTipo);
  const vistas = asesorias
    .filter((a) => a.estado !== "cancelada")
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.inicio - b.inicio)
    .filter((a) => !curso || a.grupoId === curso.id)
    .map((a) => vistaAsesoria(a, { grupo: grupoDe(a.grupoId), locale, agenda: agendaVista, paraProfesor: true }, ahora));
  const porRegistrar = (db.asesorias ?? []).filter((a) => a.estado === "agendada" && yaPaso(a, ahora)).length;
  const parametros = curso ? `curso=${curso.id}&` : "";
  const tc = ta.calendario;
  // Por omisión, las actividades del día; ?semana= sin vista (enlaces de antes) abre el editor.
  const vista = q.vista === "mes" || q.vista === "semana" || q.vista === "editar" ? q.vista : q.semana ? "editar" : "dia";
  const fechaVista = fechaValida(q.fecha) ?? fechaValida(q.semana) ?? hoy;
  const ruta = (c: { vista?: string; fecha?: string; curso?: string | null; evento?: string; nuevo?: boolean }) => {
    const p = new URLSearchParams();
    const v = c.vista ?? vista;
    if (v !== "dia") p.set("vista", v);
    const f = c.fecha ?? fechaVista;
    if (v === "editar") p.set("semana", lunesDe(f));
    else p.set("fecha", f);
    const cu = c.curso === null ? undefined : (c.curso ?? curso?.id);
    if (cu) p.set("curso", cu);
    if (c.evento) p.set("evento", c.evento);
    if (c.nuevo) p.set("nuevo", "1");
    return `/profesor/agenda?${p}`;
  };
  // Eventos que el profesor dio de alta o a los que lo invitaron; aviso de invitaciones y asesorías nuevas.
  const persona: PersonaCalendario = { tipo: "profesor", id: profesor.id };
  const eventos = db.eventosCalendario ?? [];
  const pendientes = invitacionesNuevas(eventos, persona, hoy) + asesoriasNuevas(db.asesorias ?? [], profesor.id, hoy) > 0;
  const pestana = (v: string, texto: string) => (
    <Link
      key={v}
      href={ruta({ vista: v })}
      role="tab"
      aria-selected={vista === v}
      className={`rounded-md px-3 py-1.5 font-medium ${vista === v ? "bg-white text-tinta-700 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
    >
      {texto}
    </Link>
  );
  // Día, Semana y Mes; a la derecha, "Editar mi agenda".
  const pestanas = (
    <div className="flex flex-wrap items-center gap-2" role="tablist">
      <div className="inline-flex rounded-lg bg-slate-100 p-1 text-sm">
        {pestana("dia", tc.vistaDia)}
        {pestana("semana", tc.vistaSemana)}
        {pestana("mes", tc.vistaMes)}
      </div>
      <div className="inline-flex rounded-lg bg-slate-100 p-1 text-sm">{pestana("editar", `✏️ ${tc.editar}`)}</div>
    </div>
  );

  if (vista !== "editar") {
    const abierto = typeof q.evento === "string" ? eventos.find((e) => e.id === q.evento) : undefined;
    const nuevo = q.nuevo === "1";
    const todo = abierto || nuevo ? await leer() : undefined;
    const profesores = (todo?.profesores ?? []).map((p) => ({ id: p.id, nombre: p.nombre }));
    // Calendario general (solo lectura) de todos los cursos o de uno.
    const mes = fechaVista.slice(0, 7);
    const lunes = lunesDe(fechaVista);
    const dia = diaHabil(fechaVista);
    const dias = vista === "mes" ? semanasDelMes(fechaVista).flat() : vista === "semana" ? fechasSemana(lunes) : [dia];
    const fmt = (f: string, o: Intl.DateTimeFormatOptions) => new Date(`${f}T12:00:00Z`).toLocaleDateString(locale, { ...o, timeZone: "UTC" });
    return (
      <>
        <Encabezado
          migas={[{ texto: t.profesor.comun.panel, href: "/profesor" }]}
          rutaEtiqueta={t.profesor.comun.ruta}
          titulo={`🗓️ ${tc.titulo}`}
          subtitulo={tc.subtituloProfesor}
        />
        <MarcarCalendarioVisto rol="profesor" pendientes={pendientes} />
        {todo && (
          <PanelEvento
            key={abierto?.id ?? "nuevo"}
            rol="profesor"
            evento={abierto && vistaEvento(abierto, persona, { grupos: todo.grupos, profesores, alumnos: todo.cuentasAlumno.map((c) => ({ id: c.id, nombre: c.nombre })) })}
            fechaInicial={fechaVista < hoy ? hoy : diaHabil(fechaVista)}
            cursos={cursosInvitables(persona, activos, profesores)}
            cursoInicial={curso?.id}
            cerrarHref={ruta({})}
          />
        )}
        <CalendarioGeneral
          t={t}
          locale={locale}
          vista={vista}
          dias={dias.map((f) => ({
            fecha: f,
            delMes: vista !== "mes" || f.startsWith(mes),
            items: [
              ...hoyProfesor({ agenda: agendaVista, asesorias: db.asesorias ?? [], actividades: db.actividades, coloresTipo: profesor.config?.coloresTipo, grupos: activos, fecha: f, grupoId: curso?.id }),
              ...itemsDeEventos(eventos, persona, f, {
                grupoId: curso?.id,
                href: (e) => ruta({ evento: e.id }),
                curso: (id) => {
                  const g = db.grupos.find((x) => x.id === id);
                  return g ? `${g.materia} · ${g.nombre}` : undefined;
                },
              }),
            ].sort((a, b) => a.inicio - b.inicio || (a.fin ?? a.inicio) - (b.fin ?? b.inicio)),
          }))}
          hoy={hoy}
          titulo={
            vista === "mes"
              ? fmt(`${mes}-01`, { month: "long", year: "numeric" })
              : vista === "dia"
                ? fmt(dia, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
                : `${fmt(dias[0], { day: "numeric", month: "short" })} – ${fmt(dias[4], { day: "numeric", month: "short", year: "numeric" })}`
          }
          ruta={ruta}
          anterior={vista === "mes" ? mesVecino(fechaVista, -1) : vista === "dia" ? diaHabil(dia, -1) : sumarDias(lunes, -7)}
          siguiente={vista === "mes" ? mesVecino(fechaVista, 1) : vista === "dia" ? diaHabil(dia, 1) : sumarDias(lunes, 7)}
          actual={hoy}
          cursos={activos.map((g) => ({ id: g.id, nombre: `${g.materia} · ${g.nombre}` }))}
          curso={curso?.id}
          pestanas={pestanas}
          acciones={
            <Link href={ruta({ nuevo: true })} className="rounded-lg bg-tinta-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-tinta-700">
              {tc.eventos.nuevo}
            </Link>
          }
        />
      </>
    );
  }

  return (
    <>
      <Encabezado
        migas={[
          { texto: t.profesor.comun.panel, href: "/profesor" },
          ...(curso ? [{ texto: `${curso.materia} · ${curso.nombre}`, href: `/profesor/grupos/${curso.id}` }] : []),
        ]}
        rutaEtiqueta={t.profesor.comun.ruta}
        titulo={`🗓️ ${ta.agenda}`}
        subtitulo={tp.subtitulo}
        acciones={
          curso && (
            <Link href={`/profesor/grupos/${curso.id}/asesorias`} className="text-sm font-medium text-tinta-700 hover:underline">
              {tp.verCurso} →
            </Link>
          )
        }
      />
      <div className="mb-4">{pestanas}</div>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Tarjeta className="!p-4">
          <p className="text-xs text-slate-500">{tp.disponibleSemana}</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-700">{duracionTexto(minutosDisponibles(agendaVista, fechas))}</p>
        </Tarjeta>
        <Tarjeta className="!p-4">
          <p className="text-xs text-slate-500">{tp.agendadasSemana}</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{citas.length}</p>
        </Tarjeta>
        <Tarjeta className="!p-4">
          <p className="text-xs text-slate-500">{tp.porRegistrar}</p>
          <p className={`mt-1 text-2xl font-semibold ${porRegistrar ? "text-aviso" : "text-slate-900"}`}>{porRegistrar}</p>
          <p className="text-xs text-slate-500">{tp.porRegistrarTexto}</p>
        </Tarjeta>
      </div>
      <AgendaSemanal
        key={semana}
        semana={semana}
        fechas={fechas}
        hoy={hoy}
        semanales={celdasDeBloques(bloques.filter((b) => !b.fecha))}
        deLaSemana={celdasDeBloques(bloques.filter((b) => b.fecha && enSemana.has(b.fecha)))}
        citas={citas}
        entregas={entregas}
        cursos={activos.map((g) => ({ id: g.id, nombre: `${g.materia} · ${g.nombre}`, ...(g.inicio ? { inicio: g.inicio } : {}), ...(g.fin ? { fin: g.fin } : {}) }))}
        cursoInicial={curso?.id}
        etiquetas={agenda?.etiquetas ?? []}
        pais={paisDeAsuetos(pais)}
        asuetos={agenda?.asuetos !== false}
        rutaBase={`/profesor/agenda?vista=editar&${parametros}`}
        anterior={sumarDias(semana, -7)}
        siguiente={sumarDias(semana, 7)}
        actual={actual}
      />
      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">
          {tp.asesoriasSemana} {curso && <span className="text-sm font-normal text-slate-500">· {formato(tp.delCurso, { curso: `${curso.materia} · ${curso.nombre}` })}</span>}
        </h2>
        {vistas.length === 0 ? (
          <p className="rounded-xl bg-white px-5 py-4 text-sm text-slate-500 shadow-sm ring-1 ring-slate-200">{tp.sinAsesoriasSemana}</p>
        ) : (
          <ul className="space-y-3">
            {vistas.map((v) => (
              <FichaAsesoriaProfesor key={v.id} a={v} mostrarCurso={!curso} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

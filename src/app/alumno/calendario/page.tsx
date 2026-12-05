import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CalendarioGeneral, type DiaCalendario } from "@/components/calendario-general";
import { MarcarCalendarioVisto, PanelEvento } from "@/components/panel-evento";
import { Encabezado } from "@/components/ui";
import { diaHabil, hoyAlumno, mesVecino, semanasDelMes } from "@/lib/agenda-hoy";
import { ahoraEnMexico, fechaValida, fechasSemana, lunesDe, sumarDias } from "@/lib/asesorias";
import { leer } from "@/lib/almacen";
import { textos } from "@/lib/i18n/servidor";
import { cursosInvitables, invitacionesNuevas, itemsDeEventos, vistaEvento, type PersonaCalendario } from "@/lib/eventos-calendario";
import { actividadesVisibles } from "@/lib/portal-alumno";
import { alumnoActual } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.asesorias.calendario.titulo };
}

/**
 * Calendario general del alumno: clases que el profesor ligó a sus cursos, actividades comunes,
 * asesorías, cierres de entrega y asuetos, por semana o por mes, con filtro por curso.
 */
export default async function CalendarioAlumno({ searchParams }: PageProps<"/alumno/calendario">) {
  const alumno = await alumnoActual();
  if (!alumno) redirect("/alumno");
  const { t, locale } = await textos();
  const tc = t.asesorias.calendario;
  const q = await searchParams;
  const db = await leer();
  const ahora = new Date();
  const hoy = ahoraEnMexico(ahora).fecha;
  const vista = q.vista === "mes" ? "mes" : q.vista === "semana" ? "semana" : "dia";
  const fecha = fechaValida(q.fecha) ?? hoy;
  const archivados = db.cuentasAlumno.find((c) => c.id === alumno.id)?.archivados ?? {};
  const activos = alumno.cursos.filter(({ grupo }) => !archivados[grupo.id]);
  const curso = typeof q.curso === "string" && activos.some((c) => c.grupo.id === q.curso) ? q.curso : undefined;
  const cursos = activos.map(({ grupo, alumno: enCurso }) => ({ grupo, matricula: enCurso.matricula, agenda: (db.agendas ?? []).find((a) => a.profesorId === grupo.profesorId) }));
  const actividades = activos.flatMap(({ grupo }) => actividadesVisibles(db.actividades, grupo.id, ahora));
  // Eventos que el alumno dio de alta o a los que lo invitaron (de sus cursos activos o sin curso).
  const persona: PersonaCalendario = { tipo: "alumno", id: alumno.id, cursos: alumno.cursos.map((c) => ({ grupoId: c.grupo.id, matricula: c.alumno.matricula })) };
  const eventos = (db.eventosCalendario ?? []).filter((e) => !e.grupoId || !archivados[e.grupoId]);
  const nombreCurso = (id: string) => activos.find((c) => c.grupo.id === id)?.grupo;
  const itemsDe = (f: string) =>
    [
      ...hoyAlumno({ cursos, asesorias: db.asesorias ?? [], actividades, fecha: f, grupoId: curso }),
      ...itemsDeEventos(eventos, persona, f, {
        grupoId: curso,
        href: (e) => ruta({ evento: e.id }),
        curso: (id) => {
          const g = nombreCurso(id);
          return g ? `${g.materia} · ${g.nombre}` : undefined;
        },
      }),
    ].sort((a, b) => a.inicio - b.inicio || (a.fin ?? a.inicio) - (b.fin ?? b.inicio));

  const mes = fecha.slice(0, 7);
  const lunes = lunesDe(fecha);
  const dia = diaHabil(fecha);
  const fechas = vista === "mes" ? semanasDelMes(fecha).flat() : vista === "semana" ? fechasSemana(lunes) : [dia];
  const dias: DiaCalendario[] = fechas.map((f) => ({ fecha: f, items: itemsDe(f), delMes: vista !== "mes" || f.startsWith(mes) }));
  const fmt = (f: string, o: Intl.DateTimeFormatOptions) => new Date(`${f}T12:00:00Z`).toLocaleDateString(locale, { ...o, timeZone: "UTC" });
  const titulo =
    vista === "mes"
      ? fmt(`${mes}-01`, { month: "long", year: "numeric" })
      : vista === "dia"
        ? fmt(dia, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
        : `${fmt(fechas[0], { day: "numeric", month: "short" })} – ${fmt(fechas[4], { day: "numeric", month: "short", year: "numeric" })}`;
  function ruta(c: { vista?: string; fecha?: string; curso?: string | null; evento?: string; nuevo?: boolean }) {
    const p = new URLSearchParams();
    const v = c.vista ?? vista;
    if (v !== "dia") p.set("vista", v);
    p.set("fecha", c.fecha ?? fecha);
    const cu = c.curso === null ? undefined : (c.curso ?? curso);
    if (cu) p.set("curso", cu);
    if (c.evento) p.set("evento", c.evento);
    if (c.nuevo) p.set("nuevo", "1");
    return `/alumno/calendario?${p}`;
  }
  // Panel de un evento (?evento=) o de uno nuevo (?nuevo=1).
  const abierto = typeof q.evento === "string" ? eventos.find((e) => e.id === q.evento) : undefined;
  const nuevo = q.nuevo === "1";
  const grupos = activos.map((c) => c.grupo);
  const profesores = db.profesores.map((p) => ({ id: p.id, nombre: p.nombre }));
  const pendientes = invitacionesNuevas(db.eventosCalendario ?? [], persona, hoy) > 0;

  return (
    <>
      <Encabezado migas={[{ texto: t.alumno.panel.titulo, href: "/alumno" }]} rutaEtiqueta={t.profesor.comun.ruta} titulo={`🗓️ ${tc.titulo}`} subtitulo={tc.subtituloAlumno} />
      <MarcarCalendarioVisto rol="alumno" pendientes={pendientes} />
      {(nuevo || abierto) && (
        <PanelEvento
          key={abierto?.id ?? "nuevo"}
          rol="alumno"
          evento={abierto && vistaEvento(abierto, persona, { grupos: db.grupos, profesores, alumnos: db.cuentasAlumno.map((c) => ({ id: c.id, nombre: c.nombre })) })}
          fechaInicial={fecha < hoy ? hoy : diaHabil(fecha)}
          cursos={cursosInvitables(persona, grupos, profesores)}
          cursoInicial={curso}
          cerrarHref={ruta({})}
        />
      )}
      <CalendarioGeneral
        t={t}
        locale={locale}
        vista={vista}
        dias={dias}
        hoy={hoy}
        titulo={titulo}
        ruta={ruta}
        anterior={vista === "mes" ? mesVecino(fecha, -1) : vista === "dia" ? diaHabil(dia, -1) : sumarDias(lunes, -7)}
        siguiente={vista === "mes" ? mesVecino(fecha, 1) : vista === "dia" ? diaHabil(dia, 1) : sumarDias(lunes, 7)}
        actual={hoy}
        cursos={activos.map(({ grupo }) => ({ id: grupo.id, nombre: `${grupo.materia} · ${grupo.nombre}` }))}
        curso={curso}
        acciones={
          <Link href={ruta({ nuevo: true })} className="rounded-lg bg-tinta-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-tinta-700">
            {tc.eventos.nuevo}
          </Link>
        }
      />
    </>
  );
}

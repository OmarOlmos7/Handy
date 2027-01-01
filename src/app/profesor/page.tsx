import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { AgendaHoyProximas } from "@/components/actividades-hoy";
import { TarjetaCurso } from "@/components/tarjeta-curso";
import { Corredera } from "@/components/corredera";
import { ColumnaAlineada } from "@/components/columna-alineada";
import { Encabezado, Tarjeta } from "@/components/ui";
import { estadoActividad, leer } from "@/lib/almacen";
import { sinLeerProfesor } from "@/lib/avisos";
import { resumenAsesorias } from "@/lib/asesorias";
import { textoPeriodo } from "@/lib/asesorias-vista";
import { agruparPorColor } from "@/lib/colores";
import { asignaturaDelCurso } from "@/lib/asignaturas";
import { datosProfesor } from "@/lib/sesion";
import { logrosDe } from "@/lib/logros";
import { formato } from "@/lib/i18n/idiomas";
import { ipDeCabeceras, textos } from "@/lib/i18n/servidor";
import { hoyProfesor, proximosDias } from "@/lib/agenda-hoy";
import { ahoraEnMexico } from "@/lib/asesorias";
import { periodoActual } from "@/lib/periodos-evaluacion";
import { paisDeIp } from "@/lib/clima-servidor";
import { proyectosComoEvaluador } from "@/lib/proyectos-servidor";
import { esperaCreditosDe } from "@/lib/espera-creditos";


export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.profesor.panel.meta };
}

export default async function PanelProfesor() {
  const { db, profesor } = await datosProfesor();
  const { t, locale } = await textos();
  const tp = t.profesor.panel;
  // Los cursos archivados no salen en el panel; se ven y desarchivan en Configuración.
  const grupos = db.grupos.filter((g) => !g.archivado);
  const archivados = db.grupos.length - grupos.length;
  const ta = t.archivados;
  const actividadesDeGrupo = (id: string) => db.actividades.filter((a) => a.grupoId === id);
  const porRevisar = db.actividades.filter((a) => estadoActividad(db, a) === "en_revision");
  // Evaluaciones detenidas por falta de créditos (se reanudan solas al recargar saldo).
  const enEspera = esperaCreditosDe(db, profesor.id);
  const tac = t.profesor.actividad;
  // Proyectos de otros profesores donde me invitaron a evaluar.
  const comoEvaluador = proyectosComoEvaluador(await leer(), profesor.id);
  const tpr = t.proyecto;
  const asignaturasOpciones = (db.asignaturas ?? []).map((a) => ({ id: a.id, nombre: a.nombre, nivel: a.nivel }));
  // "Actividades de hoy": agenda, asesorías y cierres de entrega de los cursos activos.
  const agenda = (db.agendas ?? [])[0];
  const pais = agenda?.pais ?? (await paisDeIp(ipDeCabeceras(await headers())));
  const datosAgenda = {
    agenda: agenda && { ...agenda, pais },
    asesorias: db.asesorias ?? [],
    actividades: db.actividades,
    grupos,
    etiquetas: new Map((agenda?.etiquetas ?? []).map((e) => [e.id, e.nombre])),
  };
  const hoy = hoyProfesor(datosAgenda);
  // "Actividades próximas": lo de los siguientes 3 días, cada uno con su día/mes.
  const proximas = proximosDias(ahoraEnMexico().fecha, (fecha) => hoyProfesor({ ...datosAgenda, fecha }));

  return (
    <>
      <Encabezado
        titulo={formato(tp.hola, { nombre: profesor.nombre.split(" ")[0] })}
        subtitulo={
          porRevisar.length
            ? formato(porRevisar.length === 1 ? tp.porRevisar1 : tp.porRevisarN, { n: porRevisar.length })
            : tp.sinPendientes
        }
      />

      {enEspera.length > 0 && (
        <div className="mb-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <p className="font-semibold">{tac.esperaTitulo}</p>
          <ul className="mt-1 list-disc pl-5">
            {enEspera.map((x) => (
              <li key={x.actividadId}>
                <Link href={`/profesor/actividades/${x.actividadId}`} className="underline">
                  {formato(tac.esperaActividad, { titulo: x.titulo, n: x.n })}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-1">
            {tac.esperaReanuda}{" "}
            <Link href="/profesor/configuracion#creditos" className="font-medium underline">
              {tac.verCreditos}
            </Link>
          </p>
        </div>
      )}

      {/* Los cursos al centro; a la derecha (arriba en pantallas angostas), lo que toca hoy. */}
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_17rem] xl:items-start xl:gap-6">
      {/* A la derecha (arriba en el teléfono): lo de hoy y lo de mañana. */}
      <aside className="mb-6 xl:col-start-2 xl:row-start-1 xl:mb-0">
        {/* Una sola tarjeta verde con lo de hoy y lo de mañana, a la altura de dos filas de cursos. */}
        <ColumnaAlineada objetivo="cursos-panel" filas={2} desde="titulo-mis-cursos">
          <AgendaHoyProximas
            hoy={hoy}
            proximas={proximas}
            t={t}
            agendaHref="/profesor/agenda"
            llenar
          />
        </ColumnaAlineada>
      </aside>
      <div id="cursos-panel" data-guia="cursos" className="min-w-0 xl:col-start-1 xl:row-start-1">
      {grupos.length === 0 && archivados === 0 && (
        <Tarjeta className="text-sm text-slate-600">
          {tp.sinCursos}{" "}
          <Link href="/profesor/grupos/nuevo" className="text-tinta-700 hover:underline">
            {tp.crearCurso}
          </Link>
        </Tarjeta>
      )}

      {grupos.length > 0 && (
        <>
          <h2 id="titulo-mis-cursos" className="mb-3 text-lg font-semibold">{tp.misCursos}</h2>
          <div className="space-y-6">
            {agruparPorColor(grupos).map(({ color, items }, _i, todos) => (
              <section key={color?.clave ?? "sin-color"}>
                {/* Con un solo grupo sin color no hace falta encabezado. */}
                {(todos.length > 1 || color) && (
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-600">
                    <span className={`h-3 w-3 rounded-full ${color ? color.punto : "border-2 border-dashed border-slate-400"}`} />
                    {color ? t.profesor.comun.nombresColores[color.clave as keyof typeof t.profesor.comun.nombresColores] : t.profesor.comun.sinColor}
                  </h3>
                )}
                {/* Cada grupo de color es una corredera de tarjetas que se desliza con el dedo (flechas en la computadora). */}
                <Corredera etiqueta={color ? t.profesor.comun.nombresColores[color.clave as keyof typeof t.profesor.comun.nombresColores] : t.profesor.comun.sinColor} separacion="gap-4 !pb-10" className="-mb-7" claseItem="w-[82vw] max-w-[20rem] sm:w-[18.5rem] [&>*]:w-full">
                  {items.map((g) => (
                    <TarjetaCurso
                      key={g.id}
                      id={g.id}
                      materia={g.materia}
                      nombre={g.nombre}
                      color={g.color}
                      imagen={g.imagen}
                      actividades={actividadesDeGrupo(g.id).length}
                      porRevisar={porRevisar.filter((a) => a.grupoId === g.id).length}
                      avisosSinLeer={sinLeerProfesor(db.avisos ?? [], g.id)}
                      inicio={g.inicio}
                      fin={g.fin}
                      horario={g.horario}
                      cadaSemanas={g.cadaSemanas}
                      periodos={g.periodos ?? []}
                      periodoEnCurso={periodoActual(g.periodos ?? [], ahoraEnMexico().fecha)}
                      periodo={textoPeriodo(t.asesorias, g.inicio, g.fin, locale)}
                      asesorias={resumenAsesorias(db.asesorias ?? [], g)}
                      asignaturas={asignaturasOpciones}
                      asignaturaId={asignaturaDelCurso(db, g)?.id ?? ""}
                      logros={resumenLogros(db, g.id)}
                    />
                  ))}
                </Corredera>
              </section>
            ))}
          </div>
        </>
      )}
      {comoEvaluador.length > 0 && (
        <section className="mt-8" aria-labelledby="como-evaluador">
          <h2 id="como-evaluador" className="text-lg font-semibold">
            🛠️ {tpr.dondeEvaluas}
          </h2>
          <p className="mb-3 text-sm text-slate-500">{tpr.dondeEvaluasNota}</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {comoEvaluador.map(({ proyecto, grupo, dueno }) => (
              <Link key={proyecto.id} href={`/profesor/proyectos/${proyecto.id}`} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition hover:ring-tinta-300">
                <span className="block font-semibold text-slate-900">{proyecto.titulo}</span>
                <span className="mt-0.5 block text-sm text-slate-600">
                  {grupo.materia} · {grupo.nombre}
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  {formato(tpr.deProfesor, { nombre: dueno })} · {formato(tpr.cerradasDe, { c: proyecto.etapas.filter((e) => e.cerradaEn).length, n: proyecto.etapas.length })}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {archivados > 0 && (
        <p className="mt-6 text-sm">
          <Link href="/profesor/configuracion?archivados=1#archivados" className="inline-flex items-center gap-1.5 text-slate-500 hover:text-tinta-700 hover:underline">
            🗄️ {archivados === 1 ? ta.verArchivados1 : formato(ta.verArchivadosN, { n: archivados })} →
          </Link>
        </p>
      )}
      </div>
      </div>
    </>
  );
}

/** Engrane de la tarjeta: insignias activas y premios que esperan entregarse. */
function resumenLogros(db: Parameters<typeof logrosDe>[0], grupoId: string) {
  const l = logrosDe(db, grupoId);
  return { activo: l.activo, porEntregar: l.canjes.filter((c) => c.estado === "solicitado").length };
}

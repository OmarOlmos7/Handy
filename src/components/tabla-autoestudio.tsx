// Tabla de actividades autoasignadas de un alumno: la ve el alumno (con enlace a cada una) y el
// profesor desde el cuaderno de calificaciones.
import Link from "next/link";
import type { ReactNode } from "react";
import { autoactividadesPorTipo, duracion, resumenAutoestudio } from "@/lib/autoestudio";
import { autoactividadesPendientes, autoactividadesPorUnidad, type VistaAutoestudio } from "@/lib/autoestudio-vistas";
import type { Diccionario } from "@/lib/i18n/diccionario";
import { formato } from "@/lib/i18n/idiomas";
import type { Asignatura, Autoactividad } from "@/lib/tipos";
import { colorCalificacion } from "./ui";

const ICONO = { practica: "📝", manuscrita: "✍️", videos: "🎬", lectura: "📖", tarjetas: "🃏" } as const;

function fecha(iso: string, locale: string) {
  return new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/Mexico_City" });
}

export function ResumenAutoestudioTexto({ lista, grupoId, matricula, t }: { lista: Autoactividad[]; grupoId: string; matricula: string; t: Diccionario }) {
  const r = resumenAutoestudio(lista, grupoId, matricula);
  return <>{formato(t.autoestudio.tabla.resumen, { n: r.completadas, p: r.promedio === null ? "—" : r.promedio, t: duracion(r.segundos) })}</>;
}

export function TablaAutoestudio({ lista, t, locale, enlaces, profesor, sinTipo, enSeccion }: { lista: Autoactividad[]; t: Diccionario; locale: string; enlaces?: boolean; profesor?: boolean; /** Dentro de la sección de su tipo: la columna sobra. */ sinTipo?: boolean; /** Sin marco propio (va dentro de una sección plegable). */ enSeccion?: boolean }) {
  const ta = t.autoestudio;
  const tt = ta.tabla;
  if (lista.length === 0) return <p className="rounded-xl bg-white px-5 py-4 text-sm text-slate-500 shadow-sm ring-1 ring-slate-200">{profesor ? ta.profesor.vacio : tt.vacio}</p>;
  const ordenada = [...lista].sort((a, b) => (b.completadaEn ?? b.creadaEn).localeCompare(a.completadaEn ?? a.creadaEn));
  return (
    <div className={enSeccion ? "overflow-x-auto" : "overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200"}>
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th className="min-w-44 px-4 py-2">{tt.actividad}</th>
            {!sinTipo && <th className="px-3 py-2">{tt.tipo}</th>}
            <th className="px-3 py-2">{tt.fecha}</th>
            <th className="px-3 py-2 text-center">{tt.tiempo}</th>
            <th className="px-3 py-2 text-center">{tt.nota}</th>
            <th className="px-3 py-2">{tt.comentario}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {ordenada.map((a) => (
            <tr key={a.id} className="align-top hover:bg-slate-50/70">
              <td className="px-4 py-2.5">
                {enlaces ? (
                  <Link href={`/alumno/autoestudio/${a.id}`} className="font-medium text-slate-900 hover:text-tinta-700">
                    {a.titulo}
                  </Link>
                ) : (
                  <span className="font-medium text-slate-900">{a.titulo}</span>
                )}
                <span className="block text-xs text-slate-500">{a.tema}</span>
                <span className="mt-1 inline-block rounded-md bg-violet-100 px-1.5 py-0.5 text-[11px] font-semibold text-violet-800">{formato(ta.asignadaPor, { quien: ta.quienEstudiante })}</span>
              </td>
              {!sinTipo && (
                <td className="min-w-32 px-3 py-2.5 text-slate-700">
                  {ICONO[a.tipo]} {ta.tipos[a.tipo]}
                </td>
              )}
              <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">{fecha(a.completadaEn ?? a.creadaEn, locale)}</td>
              <td className="whitespace-nowrap px-3 py-2.5 text-center tabular-nums text-slate-700">{a.segundos ? duracion(a.segundos) : "—"}</td>
              <td className="px-3 py-2.5 text-center">
                {a.estado === "completada" && a.calificacion !== undefined ? (
                  <span className={`text-base font-semibold tabular-nums ${colorCalificacion(a.calificacion, 100)}`}>{a.calificacion}</span>
                ) : enlaces ? (
                  <Link href={`/alumno/autoestudio/${a.id}`} className="rounded-lg bg-tinta-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-tinta-700">
                    {tt.continuar}
                  </Link>
                ) : (
                  <span className="text-xs text-slate-500">{a.estado === "evaluando" ? tt.evaluando : tt.pendiente}</span>
                )}
              </td>
              <td className="max-w-64 px-3 py-2.5 text-slate-700">
                {a.animo && <span className="mr-1 text-lg">{a.animo}</span>}
                {a.sentir}
                {profesor && a.alerta && (
                  <span title={ta.profesor.alertaAyuda} className="mt-1 block rounded-md bg-error-suave px-1.5 py-0.5 text-xs font-semibold text-error">
                    ⚠ {ta.profesor.alerta}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Una sección plegable de autoasignadas con su resumen (terminadas, por hacer, promedio). */
function SeccionAuto({
  titulo,
  lista,
  terminadas,
  porHacer,
  promedio,
  abierta,
  sinTipo,
  t,
  locale,
}: {
  titulo: ReactNode;
  lista: Autoactividad[];
  terminadas: number;
  porHacer: number;
  promedio: number | null;
  abierta: boolean;
  sinTipo?: boolean;
  t: Diccionario;
  locale: string;
}) {
  return (
    <details open={abierta} className="group rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-4 py-3 hover:bg-slate-50 sm:px-5 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-slate-400 transition group-open:rotate-90">
          ▸
        </span>
        <span className="font-semibold text-slate-900">{titulo}</span>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-600">{lista.length}</span>
        <span className="ml-auto text-xs text-slate-500">{formato(t.autoestudio.tabla.resumenTipo, { t: terminadas, h: porHacer, p: promedio ?? "—" })}</span>
      </summary>
      <div className="border-t border-slate-100">
        <TablaAutoestudio lista={lista} t={t} locale={locale} enlaces sinTipo={sinTipo} enSeccion />
      </div>
    </details>
  );
}

/**
 * Las autoasignadas del alumno en secciones plegables por tipo (Práctica, A mano, Videos…), cada
 * una con cuántas terminó, cuántas le faltan y su promedio. Abren las que tienen algo por hacer.
 */
export function SeccionesAutoestudio({ lista, t, locale }: { lista: Autoactividad[]; t: Diccionario; locale: string }) {
  const ta = t.autoestudio;
  const grupos = autoactividadesPorTipo(lista);
  if (grupos.length === 0) return <TablaAutoestudio lista={[]} t={t} locale={locale} />;
  const algunaPendiente = grupos.some((g) => g.porHacer > 0);
  return (
    <div className="space-y-3">
      {grupos.map((g, i) => (
        <SeccionAuto
          key={g.tipo}
          titulo={`${ICONO[g.tipo]} ${ta.tipos[g.tipo]}`}
          lista={g.lista}
          terminadas={g.terminadas}
          porHacer={g.porHacer}
          promedio={g.promedio}
          abierta={g.porHacer > 0 || (!algunaPendiente && i === 0)}
          sinTipo
          t={t}
          locale={locale}
        />
      ))}
    </div>
  );
}

/** Autoasignadas por unidad del temario (con la columna de tipo); sin temario, un aviso y la lista completa. */
function SeccionesPorUnidad({ lista, unidades, t, locale }: { lista: Autoactividad[]; unidades: Asignatura["unidades"] | null; t: Diccionario; locale: string }) {
  const tt = t.autoestudio.tabla;
  if (lista.length === 0) return <TablaAutoestudio lista={[]} t={t} locale={locale} />;
  if (!unidades || unidades.length === 0)
    return (
      <div className="space-y-3">
        <p className="rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-900 ring-1 ring-amber-200">{tt.sinTemario}</p>
        <TablaAutoestudio lista={lista} t={t} locale={locale} enlaces />
      </div>
    );
  const grupos = autoactividadesPorUnidad(lista, unidades);
  const algunaPendiente = grupos.some((g) => g.porHacer > 0);
  return (
    <div className="space-y-3">
      {grupos.map((g, i) => (
        <SeccionAuto
          key={g.indice ?? "sin-unidad"}
          titulo={
            g.indice === null ? (
              `🗂️ ${tt.sinUnidad}`
            ) : (
              <>
                <span className="mr-1.5 rounded-md bg-tinta-50 px-1.5 py-0.5 text-xs font-semibold text-tinta-700">{formato(tt.unidadN, { n: g.indice + 1 })}</span>
                {g.nombre}
              </>
            )
          }
          lista={g.lista}
          terminadas={g.terminadas}
          porHacer={g.porHacer}
          promedio={g.promedio}
          abierta={g.porHacer > 0 || (!algunaPendiente && i === 0)}
          t={t}
          locale={locale}
        />
      ))}
    </div>
  );
}

/** Basculante de la vista de autoasignadas: son enlaces (?ver=…) con el aspecto del Basculante. */
export function BasculanteAutoestudio({ base, activa, t }: { base: string; activa: VistaAutoestudio; t: Diccionario }) {
  const tt = t.autoestudio.tabla;
  const opciones: { valor: VistaAutoestudio; texto: string; icono: string }[] = [
    { valor: "tipo", texto: tt.vistaTipo, icono: "🧩" },
    { valor: "unidad", texto: tt.vistaUnidad, icono: "📚" },
    { valor: "pendientes", texto: tt.vistaPendientes, icono: "⏳" },
    { valor: "todas", texto: tt.vistaTodas, icono: "📋" },
  ];
  return (
    <nav aria-label={tt.vistaEtiqueta} className="inline-flex max-w-full flex-wrap gap-1 rounded-3xl bg-tinta-600 p-1 shadow-sm sm:rounded-full">
      {opciones.map((o) => {
        const activo = o.valor === activa;
        return (
          <Link
            key={o.valor}
            href={o.valor === "tipo" ? base : `${base}?ver=${o.valor}`}
            scroll={false}
            aria-current={activo ? "page" : undefined}
            className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              activo ? "bg-white text-tinta-700 shadow" : "text-white/90 hover:bg-white/15 hover:text-white"
            }`}
          >
            {activo ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            ) : (
              <span aria-hidden className="shrink-0">
                {o.icono}
              </span>
            )}
            <span>{o.texto}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Las autoasignadas según la vista del basculante: por tipo, por unidad, pendientes o todas. */
export function VistaAutoasignadas({ lista, vista, unidades, t, locale }: { lista: Autoactividad[]; vista: VistaAutoestudio; unidades: Asignatura["unidades"] | null; t: Diccionario; locale: string }) {
  if (vista === "unidad") return <SeccionesPorUnidad lista={lista} unidades={unidades} t={t} locale={locale} />;
  if (vista === "pendientes") {
    const pendientes = autoactividadesPendientes(lista);
    if (lista.length > 0 && pendientes.length === 0) return <p className="rounded-xl bg-white px-5 py-4 text-sm text-slate-500 shadow-sm ring-1 ring-slate-200">{t.autoestudio.tabla.sinPendientes}</p>;
    return <TablaAutoestudio lista={pendientes} t={t} locale={locale} enlaces />;
  }
  if (vista === "todas") return <TablaAutoestudio lista={lista} t={t} locale={locale} enlaces />;
  return <SeccionesAutoestudio lista={lista} t={t} locale={locale} />;
}

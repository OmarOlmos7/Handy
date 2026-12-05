// Vista rápida del alumno, debajo de la línea de tiempo: las actividades que puede entregar ya y aún no
// entrega, de la que vence antes a la más lejana. Plegable; abierta mientras haya pendientes.
import Link from "next/link";
import { IconoDescargar } from "@/components/iconos";
import type { Diccionario } from "@/lib/i18n/diccionario";
import { formato } from "@/lib/i18n/idiomas";
import { iconoTipoActividad } from "@/lib/iconos-tipo";
import { diasParaCierre, type ActividadDelAlumno } from "@/lib/portal-alumno";
import type { ProximaActividad } from "@/lib/proximas-actividades";
import { ZONA_HORARIA as ZONA, fechaHoraLarga } from "@/lib/resultados";

/** Tono de la fecha según lo que falta: hoy o mañana en rojo, hasta 3 días en ámbar. */
function tono(dias: number | undefined) {
  if (dias === undefined) return { bloque: "bg-slate-100 text-slate-600", chip: "bg-slate-100 text-slate-600" };
  if (dias <= 1) return { bloque: "bg-error text-white", chip: "bg-error-suave text-error" };
  if (dias <= 3) return { bloque: "bg-aviso text-white", chip: "bg-aviso-suave text-aviso" };
  return { bloque: "bg-tinta-600 text-white", chip: "bg-tinta-50 text-tinta-700" };
}

export function PendientesAlumno({ pendientes, ahora, t, locale }: { pendientes: ActividadDelAlumno[]; ahora: Date; t: Diccionario; locale: string }) {
  const tc = t.alumno.cursos;
  return (
    <details open={pendientes.length > 0} className="group mb-6 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3.5 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-slate-400 transition group-open:rotate-90">
          ▸
        </span>
        <span aria-hidden className="text-xl">
          ⏰
        </span>
        <h2 className="text-base font-semibold text-slate-900">{tc.pendientesTitulo}</h2>
        <span className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold ${pendientes.length ? "bg-error-suave text-error" : "bg-acierto-suave text-acierto"}`}>
          {pendientes.length}
        </span>
      </summary>
      <div className="border-t border-slate-100">
        {pendientes.length === 0 ? (
          <p className="px-5 py-4 text-sm text-slate-600">{tc.pendientesNinguna}</p>
        ) : (
          <>
            <p className="px-5 pt-3 text-xs text-slate-500">{tc.pendientesNota}</p>
            <ol className="divide-y divide-slate-100">
              {pendientes.map(({ actividad: a }) => {
                const dias = a.envioHasta ? diasParaCierre(a.envioHasta, ahora) : undefined;
                const c = tono(dias);
                const fecha = a.envioHasta ? new Date(a.envioHasta) : undefined;
                const cuando =
                  dias === undefined ? tc.sinCierre : dias <= 0 ? tc.venceHoy : dias === 1 ? tc.venceManana : formato(tc.venceEnN, { n: dias });
                return (
                  <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                    <span className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl leading-none ${c.bloque}`} aria-hidden>
                      {fecha ? (
                        <>
                          <span className="text-lg font-bold">{fecha.toLocaleDateString(locale, { day: "numeric", timeZone: ZONA })}</span>
                          <span className="mt-0.5 text-[10px] font-semibold uppercase">
                            {fecha.toLocaleDateString(locale, { month: "short", timeZone: ZONA }).replace(".", "")}
                          </span>
                        </>
                      ) : (
                        <span className="text-lg">∞</span>
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold text-slate-900" title={a.titulo}>
                        {a.etiqueta && (
                          <span aria-hidden className="mr-1">
                            {iconoTipoActividad(a.etiqueta)}
                          </span>
                        )}
                        {a.titulo}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                        <span className={`whitespace-nowrap rounded-md px-1.5 py-0.5 font-semibold ${c.chip}`}>{cuando}</span>
                        {a.envioHasta && <span>{formato(tc.venceEl, { f: fechaHoraLarga(a.envioHasta, locale) })}</span>}
                      </p>
                    </div>
                    <a
                      href={`/api/actividades/${a.id}/pdf`}
                      title={tc.descargarPdf}
                      aria-label={`${tc.descargarPdf}: ${a.titulo}`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-tinta-50 hover:text-tinta-700"
                    >
                      <IconoDescargar />
                    </a>
                    <Link href={`/entregar/${a.id}`} className="shrink-0 rounded-lg bg-tinta-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-tinta-700">
                      {tc.entregar}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </div>
    </details>
  );
}

/** Próximas actividades: lo que abre, se aplica o vence la semana siguiente (plegable, cerrada). */
export function ProximasAlumno({ proximas, desde, hasta, t, locale }: { proximas: ProximaActividad[]; desde: string; hasta: string; t: Diccionario; locale: string }) {
  const tc = t.alumno.cursos;
  const dia = (f: string, o: Intl.DateTimeFormatOptions) => new Date(`${f}T12:00:00Z`).toLocaleDateString(locale, { ...o, timeZone: "UTC" });
  const texto = { vence: tc.proximaVence, abre: tc.proximaAbre, aplica: tc.proximaAplica };
  const chip = { vence: "bg-error-suave text-error", abre: "bg-acierto-suave text-acierto", aplica: "bg-tinta-50 text-tinta-700" };
  return (
    <details className="group mb-6 -mt-3 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3.5 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-slate-400 transition group-open:rotate-90">
          ▸
        </span>
        <span aria-hidden className="text-xl">
          🗓️
        </span>
        <h2 className="text-base font-semibold text-slate-900">{tc.proximasTitulo}</h2>
        <span className="hidden text-xs text-slate-500 sm:inline">
          {dia(desde, { day: "numeric", month: "short" })} – {dia(hasta, { day: "numeric", month: "short" })}
        </span>
        <span className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold ${proximas.length ? "bg-tinta-50 text-tinta-700" : "bg-slate-100 text-slate-500"}`}>{proximas.length}</span>
      </summary>
      <div className="border-t border-slate-100">
        <p className="px-5 pt-3 text-xs text-slate-500">
          {formato(tc.proximasNota, { i: dia(desde, { weekday: "long", day: "numeric", month: "long" }), f: dia(hasta, { weekday: "long", day: "numeric", month: "long" }) })}
        </p>
        {proximas.length === 0 ? (
          <p className="px-5 py-4 text-sm text-slate-600">{tc.proximasNinguna}</p>
        ) : (
          <ol className="divide-y divide-slate-100">
            {proximas.map(({ actividad: a, fecha, motivo }) => (
              <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-slate-100 leading-none text-slate-700" aria-hidden>
                  <span className="text-lg font-bold">{dia(fecha, { day: "numeric" })}</span>
                  <span className="mt-0.5 text-[10px] font-semibold uppercase">{dia(fecha, { month: "short" }).replace(".", "")}</span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-semibold text-slate-900" title={a.titulo}>
                    {a.etiqueta && (
                      <span aria-hidden className="mr-1">
                        {iconoTipoActividad(a.etiqueta)}
                      </span>
                    )}
                    {a.titulo}
                  </p>
                  <p className="mt-0.5 text-xs">
                    <span className={`rounded-md px-1.5 py-0.5 font-semibold first-letter:uppercase ${chip[motivo]}`}>
                      {formato(texto[motivo], { f: dia(fecha, { weekday: "long", day: "numeric", month: "long" }) })}
                    </span>
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </details>
  );
}

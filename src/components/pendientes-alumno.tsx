// Vista rápida del alumno, debajo de la línea de tiempo, en correderas de postales (como las redes
// sociales): las actividades que puede entregar ya y aún no entrega, de la que vence antes a la más
// lejana, y las próximas (lo que abre, se aplica o vence la semana siguiente).
import Link from "next/link";
import { IconoDescargar } from "@/components/iconos";
import { Corredera, EncabezadoCorredera } from "@/components/corredera";
import type { Diccionario } from "@/lib/i18n/diccionario";
import { formato } from "@/lib/i18n/idiomas";
import { iconoTipoActividad } from "@/lib/iconos-tipo";
import { diasParaCierre, type ActividadDelAlumno } from "@/lib/portal-alumno";
import type { ProximaActividad } from "@/lib/proximas-actividades";
import { ZONA_HORARIA as ZONA, fechaHoraLarga } from "@/lib/resultados";

/** Ancho de cada postal: casi toda la pantalla en el teléfono (asoma la siguiente), fija en la computadora. */
export const ANCHO_POSTAL = "w-[78vw] max-w-[17rem] sm:w-[16.5rem]";

/** Tono de la postal según lo que falta: hoy o mañana en rojo, hasta 3 días en ámbar. */
function tono(dias: number | undefined) {
  if (dias === undefined) return { franja: "from-slate-400 to-slate-600", chip: "bg-slate-100 text-slate-600" };
  if (dias <= 1) return { franja: "from-rose-500 to-red-600", chip: "bg-error-suave text-error" };
  if (dias <= 3) return { franja: "from-amber-400 to-orange-500", chip: "bg-aviso-suave text-aviso" };
  return { franja: "from-tinta-500 to-indigo-600", chip: "bg-tinta-50 text-tinta-700" };
}

/** Franja de color de una postal: la fecha grande a la izquierda y el ícono del tipo a la derecha. */
function Franja({ degradado, dia, mes, icono, chip }: { degradado: string; dia?: string; mes?: string; icono?: string; chip: React.ReactNode }) {
  return (
    <div className={`relative flex h-24 items-end gap-3 overflow-hidden bg-gradient-to-br px-4 pb-3 text-white ${degradado}`}>
      {/* Círculos decorativos, para que cada postal se sienta como una imagen. */}
      <span aria-hidden className="absolute -top-6 -right-6 h-24 w-24 rounded-full bg-white/15" />
      <span aria-hidden className="absolute -bottom-10 left-16 h-20 w-20 rounded-full bg-white/10" />
      <span aria-hidden className="relative flex flex-col leading-none">
        {dia ? (
          <>
            <span className="text-4xl font-black tracking-tight">{dia}</span>
            <span className="mt-1 text-xs font-bold tracking-widest uppercase">{mes}</span>
          </>
        ) : (
          <span className="text-4xl font-black">∞</span>
        )}
      </span>
      <span className="relative mb-0.5">{chip}</span>
      {icono && (
        <span aria-hidden className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-white/90 text-xl shadow-sm">
          {icono}
        </span>
      )}
    </div>
  );
}

const POSTAL = `flex ${ANCHO_POSTAL} flex-col overflow-hidden rounded-3xl bg-white shadow-[0_2px_4px_rgba(15,23,42,0.05),0_10px_24px_rgba(15,23,42,0.08)] ring-1 ring-slate-200/80 transition hover:-translate-y-0.5 hover:shadow-[0_4px_8px_rgba(15,23,42,0.06),0_16px_32px_rgba(15,23,42,0.12)]`;

/** Postal vacía para cuando la fila no tiene nada (mismo tamaño que las demás). */
export function PostalVacia({ icono, texto }: { icono: string; texto: string }) {
  return (
    <div className={`flex ${ANCHO_POSTAL} min-h-40 flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-slate-200 bg-white/60 px-5 py-6 text-center`}>
      <span aria-hidden className="text-3xl">
        {icono}
      </span>
      <p className="text-sm text-slate-600">{texto}</p>
    </div>
  );
}

export function PendientesAlumno({ pendientes, ahora, t, locale }: { pendientes: ActividadDelAlumno[]; ahora: Date; t: Diccionario; locale: string }) {
  const tc = t.alumno.cursos;
  return (
    <section aria-labelledby="pendientes-alumno" className="mb-6">
      <EncabezadoCorredera
        id="pendientes-alumno"
        icono="⏰"
        degradado="from-rose-400 to-red-600"
        titulo={tc.pendientesTitulo}
        cuenta={pendientes.length}
        tonoCuenta={pendientes.length ? "bg-error-suave text-error" : "bg-acierto-suave text-acierto"}
        nota={pendientes.length > 0 ? tc.pendientesNota : undefined}
      />
      <Corredera etiqueta={tc.pendientesTitulo}>
        {pendientes.length === 0 ? (
          <PostalVacia icono="🎉" texto={tc.pendientesNinguna} />
        ) : (
          pendientes.map(({ actividad: a }) => {
            const dias = a.envioHasta ? diasParaCierre(a.envioHasta, ahora) : undefined;
            const c = tono(dias);
            const fecha = a.envioHasta ? new Date(a.envioHasta) : undefined;
            const cuando =
              dias === undefined ? tc.sinCierre : dias <= 0 ? tc.venceHoy : dias === 1 ? tc.venceManana : formato(tc.venceEnN, { n: dias });
            return (
              <article key={a.id} className={POSTAL}>
                <Franja
                  degradado={c.franja}
                  dia={fecha?.toLocaleDateString(locale, { day: "numeric", timeZone: ZONA })}
                  mes={fecha?.toLocaleDateString(locale, { month: "short", timeZone: ZONA }).replace(".", "")}
                  icono={a.etiqueta ? iconoTipoActividad(a.etiqueta) : undefined}
                  chip={<span className={`rounded-full bg-white px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${c.chip}`}>{cuando}</span>}
                />
                <div className="flex flex-1 flex-col gap-1 px-4 pt-3 pb-4">
                  <h3 className="line-clamp-2 text-[15px] leading-snug font-bold text-slate-900" title={a.titulo}>
                    {a.titulo}
                  </h3>
                  {a.etiqueta && <p className="text-xs font-medium text-slate-500">{a.etiqueta}</p>}
                  {a.envioHasta && <p className="text-xs text-slate-500">{formato(tc.venceEl, { f: fechaHoraLarga(a.envioHasta, locale) })}</p>}
                  <div className="mt-auto flex items-center gap-2 pt-3">
                    <Link
                      href={`/entregar/${a.id}`}
                      className="flex-1 rounded-full bg-tinta-600 px-4 py-2 text-center text-sm font-bold text-white shadow-sm transition hover:bg-tinta-700"
                    >
                      {tc.entregar}
                    </Link>
                    <a
                      href={`/api/actividades/${a.id}/pdf`}
                      title={tc.descargarPdf}
                      aria-label={`${tc.descargarPdf}: ${a.titulo}`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-tinta-50 hover:text-tinta-700"
                    >
                      <IconoDescargar />
                    </a>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </Corredera>
    </section>
  );
}

/** Próximas actividades: lo que abre, se aplica o vence la semana siguiente. */
export function ProximasAlumno({ proximas, desde, hasta, t, locale }: { proximas: ProximaActividad[]; desde: string; hasta: string; t: Diccionario; locale: string }) {
  const tc = t.alumno.cursos;
  const dia = (f: string, o: Intl.DateTimeFormatOptions) => new Date(`${f}T12:00:00Z`).toLocaleDateString(locale, { ...o, timeZone: "UTC" });
  const texto = { vence: tc.proximaVence, abre: tc.proximaAbre, aplica: tc.proximaAplica };
  const franja = { vence: "from-fuchsia-400 to-rose-500", abre: "from-emerald-400 to-teal-600", aplica: "from-sky-400 to-indigo-500" };
  const chip = { vence: "text-error", abre: "text-acierto", aplica: "text-tinta-700" };
  return (
    <section aria-labelledby="proximas-alumno" className="mb-6">
      <EncabezadoCorredera
        id="proximas-alumno"
        icono="🗓️"
        degradado="from-sky-400 to-indigo-600"
        titulo={tc.proximasTitulo}
        cuenta={proximas.length}
        tonoCuenta={proximas.length ? "bg-tinta-50 text-tinta-700" : "bg-slate-100 text-slate-500"}
        nota={`${dia(desde, { day: "numeric", month: "short" })} – ${dia(hasta, { day: "numeric", month: "short" })}`}
      />
      <Corredera etiqueta={tc.proximasTitulo}>
        {proximas.length === 0 ? (
          <PostalVacia icono="🌤️" texto={tc.proximasNinguna} />
        ) : (
          proximas.map(({ actividad: a, fecha, motivo }) => (
            <article key={a.id} className={POSTAL}>
              <Franja
                degradado={franja[motivo]}
                dia={dia(fecha, { day: "numeric" })}
                mes={dia(fecha, { month: "short" }).replace(".", "")}
                icono={a.etiqueta ? iconoTipoActividad(a.etiqueta) : undefined}
                chip={
                  <span className={`rounded-full bg-white px-2 py-0.5 text-[11px] font-bold whitespace-nowrap first-letter:uppercase ${chip[motivo]}`}>
                    {dia(fecha, { weekday: "long" })}
                  </span>
                }
              />
              <div className="flex flex-1 flex-col gap-1 px-4 pt-3 pb-4">
                <h3 className="line-clamp-2 text-[15px] leading-snug font-bold text-slate-900" title={a.titulo}>
                  {a.titulo}
                </h3>
                {a.etiqueta && <p className="text-xs font-medium text-slate-500">{a.etiqueta}</p>}
                <p className={`mt-auto pt-2 text-xs font-semibold first-letter:uppercase ${chip[motivo]}`}>
                  {formato(texto[motivo], { f: dia(fecha, { weekday: "long", day: "numeric", month: "long" }) })}
                </p>
              </div>
            </article>
          ))
        )}
      </Corredera>
    </section>
  );
}

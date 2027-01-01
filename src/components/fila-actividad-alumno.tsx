import Link from "next/link";
import { Insignia, colorCalificacion, fechaLarga } from "@/components/ui";
import { calificacion, escalaDe, formatoCal } from "@/lib/estadisticas";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { conPuntaje } from "@/lib/modalidad";
import { aperturaEnvio, estadoEnvio } from "@/lib/periodo";
import { fechaHoraLarga, resultadosDisponibles } from "@/lib/resultados";
import { colorDe } from "@/lib/colores";
import { iconoTipoActividad } from "@/lib/iconos-tipo";
import { IconoDescargar } from "@/components/iconos";
import type { Actividad, Entrega } from "@/lib/tipos";

/** Renglón de una actividad en el portal del alumno: periodo de recepción, estado y calificación. */
export async function FilaActividadAlumno({ actividad: a, entrega: e, ahora }: { actividad: Actividad; entrega?: Entrega; ahora: Date }) {
  const { t, locale } = await textos();
  const tp = t.alumno.panel;
  const tc = t.alumno.cursos;
  const f = (iso: string) => fechaHoraLarga(iso, locale);
  const enviada = Boolean(e && e.estado !== "sin_entregar");
  const publicada = e?.estado === "aprobada" && resultadosDisponibles(a, ahora);
  const recepcion = estadoEnvio(a, ahora);
  const apertura = aperturaEnvio(a);
  const periodo =
    apertura && a.envioHasta
      ? formato(tp.recepcion, { desde: f(apertura), hasta: f(a.envioHasta) })
      : a.envioHasta
        ? formato(tp.recepcionHasta, { hasta: f(a.envioHasta) })
        : apertura
          ? formato(tp.recepcionDesde, { desde: f(apertura) })
          : undefined;
  const franja = colorDe(a.color);
  const contenido = (
    <>
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          {a.titulo}
          {a.etiqueta && <span className="ml-2 rounded-md bg-slate-100 px-1.5 py-0.5 align-middle text-xs font-normal text-slate-600">{a.etiqueta}</span>}
          <span className="ml-2 rounded-md bg-sky-100 px-1.5 py-0.5 align-middle text-[11px] font-semibold text-sky-800">
            {formato(t.autoestudio.asignadaPor, { quien: t.autoestudio.quienProfesor })}
          </span>
        </p>
        <p className="text-sm text-slate-500">{fechaLarga(a.fechaAplicacion, locale)}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-medium">
          {periodo && <span className="rounded-md bg-tinta-50 px-2 py-0.5 text-tinta-700 ring-1 ring-tinta-200">{periodo}</span>}
          {!enviada &&
            (recepcion === "abierto" ? (
              <span className="rounded-md bg-acierto-suave px-2 py-0.5 text-acierto">{tp.abierta}</span>
            ) : recepcion === "proximo" ? (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">{formato(tp.abre, { f: f(apertura!) })}</span>
            ) : (
              <span className="rounded-md bg-error-suave px-2 py-0.5 text-error">{tp.cerrada}</span>
            ))}
          {a.resultadosDesde && (
            <span className="rounded-md bg-aviso-suave px-2 py-0.5 text-aviso ring-1 ring-aviso/30">
              {formato(tp.fechaVisualizacion, { fecha: f(a.resultadosDesde) })}
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
        {publicada ? (
          <>
            <Insignia tono="verde">{tp.solucionRetro}</Insignia>
            {conPuntaje(a) && (
              <span className={`text-xl font-semibold ${colorCalificacion(calificacion(a, e!), escalaDe(a))}`}>
                {formatoCal(calificacion(a, e!), escalaDe(a))}
                <span className="text-sm font-normal text-slate-400"> / {escalaDe(a)}</span>
              </span>
            )}
          </>
        ) : enviada ? (
          <>
            <Insignia tono="azul">{tp.enviado}</Insignia>
            <span className="text-xs text-slate-500">{e!.estado === "aprobada" ? tp.listosEnFecha : tp.evaluando}</span>
            <Link href={`/entregar/${a.id}`} className="text-xs font-medium text-tinta-700 hover:underline">
              {tc.verActividad} →
            </Link>
          </>
        ) : recepcion === "abierto" ? (
          <Link href={`/entregar/${a.id}`} className="rounded-lg bg-tinta-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-tinta-700">
            {tp.entregarFotos}
          </Link>
        ) : recepcion === "cerrado" ? (
          // Cerrada la recepción, la actividad sigue abierta para leerla (sin poder entregar).
          <Link href={`/entregar/${a.id}`} className="rounded-lg px-3 py-1.5 text-sm font-medium text-tinta-700 ring-1 ring-tinta-200 hover:bg-tinta-50">
            📖 {tc.verActividad}
          </Link>
        ) : null}
      </div>
    </>
  );
  const clase = `relative flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-4 ${franja ? "pl-6" : ""}`;
  const borde = franja && <span className={`absolute inset-y-0 left-0 w-1.5 ${franja.franja}`} aria-hidden />;
  // A la derecha de cada renglón, el ícono para descargar la actividad en PDF (imprimirla o
  // trabajarla en digital); va fuera del enlace del renglón para no anidar enlaces.
  return (
    <li className="flex items-stretch">
      {publicada ? (
        <Link href={`/alumno/reporte/${a.id}`} className={`${clase} min-w-0 flex-1 hover:bg-slate-50`}>
          {borde}
          {contenido}
        </Link>
      ) : (
        <div className={`${clase} min-w-0 flex-1`}>
          {borde}
          {contenido}
        </div>
      )}
      <a
        href={`/api/actividades/${a.id}/pdf`}
        title={tc.descargarPdf}
        aria-label={`${tc.descargarPdf}: ${a.titulo}`}
        className="flex w-12 shrink-0 items-center justify-center border-l border-slate-100 text-slate-500 transition hover:bg-tinta-50 hover:text-tinta-700"
      >
        <IconoDescargar />
      </a>
    </li>
  );
}

/**
 * La misma actividad como postal de la corredera de su unidad: franja de color con el ícono del tipo
 * y su estado; abajo, título, fecha y la acción que toca (entregar, ver la retroalimentación) con el
 * PDF a un lado.
 */
export async function PostalActividadAlumno({
  actividad: a,
  entrega: e,
  ahora,
  color,
}: {
  actividad: Actividad;
  entrega?: Entrega;
  ahora: Date;
  /** Color de la unidad (franja); sin él, el de la actividad o el azul de la app. */
  color?: { borde: string; nodo: string };
}) {
  const { t, locale } = await textos();
  const tp = t.alumno.panel;
  const tc = t.alumno.cursos;
  const enviada = Boolean(e && e.estado !== "sin_entregar");
  const publicada = e?.estado === "aprobada" && resultadosDisponibles(a, ahora);
  const recepcion = estadoEnvio(a, ahora);
  const apertura = aperturaEnvio(a);
  const fondo = color ? `linear-gradient(135deg, ${color.borde}, ${color.nodo})` : "linear-gradient(135deg, #3b82f6, #4338ca)";
  const estado = publicada
    ? { texto: tp.solucionRetro, clase: "bg-acierto-suave text-acierto" }
    : enviada
      ? { texto: tp.enviado, clase: "bg-tinta-50 text-tinta-700" }
      : recepcion === "abierto"
        ? { texto: tp.abierta, clase: "bg-white text-acierto" }
        : recepcion === "proximo"
          ? { texto: formato(tp.abre, { f: fechaHoraLarga(apertura!, locale) }), clase: "bg-white text-slate-700" }
          : { texto: tp.cerrada, clase: "bg-white text-error" };
  const nota = publicada && conPuntaje(a) ? calificacion(a, e!) : undefined;
  return (
    <article className="flex w-[78vw] max-w-[17rem] flex-col overflow-hidden rounded-3xl bg-white shadow-[0_2px_4px_rgba(15,23,42,0.05),0_10px_24px_rgba(15,23,42,0.08)] ring-1 ring-slate-200/80 transition hover:-translate-y-0.5 hover:shadow-[0_4px_8px_rgba(15,23,42,0.06),0_16px_32px_rgba(15,23,42,0.12)] sm:w-[16.5rem]">
      <div className="relative flex h-24 items-end justify-between gap-2 overflow-hidden px-4 pb-3 text-white" style={{ background: fondo }}>
        <span aria-hidden className="absolute -top-6 -right-6 h-24 w-24 rounded-full bg-white/15" />
        <span aria-hidden className="absolute -bottom-10 left-16 h-20 w-20 rounded-full bg-white/10" />
        <span aria-hidden className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white/90 text-2xl shadow-sm">
          {a.etiqueta ? iconoTipoActividad(a.etiqueta) : "📄"}
        </span>
        {nota !== undefined ? (
          <span className="relative rounded-2xl bg-white px-2.5 py-1 text-right leading-none shadow-sm">
            <span className={`text-xl font-black ${colorCalificacion(nota, escalaDe(a))}`}>{formatoCal(nota, escalaDe(a))}</span>
            <span className="text-xs font-medium text-slate-400"> / {escalaDe(a)}</span>
          </span>
        ) : (
          <span className={`relative max-w-[60%] truncate rounded-full px-2.5 py-0.5 text-[11px] font-bold ${estado.clase}`}>{estado.texto}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 px-4 pt-3 pb-4">
        <h3 className="line-clamp-2 text-[15px] leading-snug font-bold text-slate-900" title={a.titulo}>
          {a.titulo}
        </h3>
        <p className="text-xs text-slate-500">
          {a.etiqueta && <span className="font-medium">{a.etiqueta} · </span>}
          {fechaLarga(a.fechaAplicacion, locale)}
        </p>
        {!enviada && a.envioHasta && recepcion !== "cerrado" && (
          <p className="text-xs text-slate-500">{formato(tc.venceEl, { f: fechaHoraLarga(a.envioHasta, locale) })}</p>
        )}
        {enviada && !publicada && <p className="text-xs text-slate-500">{e!.estado === "aprobada" ? tp.listosEnFecha : tp.evaluando}</p>}
        <div className="mt-auto flex items-center gap-2 pt-3">
          {publicada ? (
            <Link href={`/alumno/reporte/${a.id}`} className="flex-1 rounded-full bg-acierto px-4 py-2 text-center text-sm font-bold text-white shadow-sm transition hover:opacity-90">
              {tp.solucionRetro}
            </Link>
          ) : !enviada && recepcion === "abierto" ? (
            <Link href={`/entregar/${a.id}`} className="flex-1 rounded-full bg-tinta-600 px-4 py-2 text-center text-sm font-bold text-white shadow-sm transition hover:bg-tinta-700">
              {tc.entregar}
            </Link>
          ) : enviada || recepcion === "cerrado" ? (
            // Entregada o con la recepción cerrada, la actividad se puede seguir leyendo.
            <Link href={`/entregar/${a.id}`} className="flex-1 rounded-full px-4 py-2 text-center text-sm font-bold text-tinta-700 ring-1 ring-tinta-200 transition hover:bg-tinta-50">
              📖 {tc.verActividad}
            </Link>
          ) : (
            <span className="flex-1" />
          )}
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
}

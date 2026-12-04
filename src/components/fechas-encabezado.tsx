// Fechas en el encabezado de la hoja y de la ficha de instrucciones, entre el logo y la línea
// separadora: alta de la actividad (fecha y hora) y cierre de la entrega (fecha y hora).
import type { Diccionario } from "@/lib/i18n/diccionario";
import { fechaHoraLarga } from "@/lib/resultados";
import { fechaLarga } from "./ui";
import type { Actividad } from "@/lib/tipos";

export function FechasEncabezado({
  actividad,
  t,
  locale,
  className = "",
}: {
  actividad: Pick<Actividad, "creadaEn" | "fechaAplicacion" | "envioHasta">;
  t: Diccionario;
  locale?: string;
  className?: string;
}) {
  const ta = t.altaReactivos;
  // Las actividades anteriores no guardaron la hora del alta: se muestra la fecha de aplicación.
  const alta = actividad.creadaEn ? fechaHoraLarga(actividad.creadaEn, locale) : fechaLarga(actividad.fechaAplicacion, locale);
  const cierre = actividad.envioHasta ? fechaHoraLarga(actividad.envioHasta, locale) : ta.sinCierre;
  return (
    <p className={`flex flex-wrap gap-x-6 gap-y-1 text-[13px] text-slate-600 ${className}`}>
      <span>
        <span aria-hidden>🗓️ </span>
        <strong className="font-semibold text-slate-800">{ta.fechaAlta}:</strong> {alta}
      </span>
      <span>
        <span aria-hidden>⏰ </span>
        <strong className="font-semibold text-slate-800">{ta.fechaCierre}:</strong> {cierre}
      </span>
    </p>
  );
}

/**
 * Modalidad de la actividad (Individual o Equipo) con ícono y contorno, con el mismo estilo que el
 * tipo de entrega de la ficha.
 */
export function ModalidadActividad({ actividad, t, className = "" }: { actividad: Pick<Actividad, "enEquipo">; t: Diccionario; className?: string }) {
  const ta = t.altaReactivos;
  return (
    <p className={`flex flex-wrap items-center gap-2 text-[13px] ${className}`}>
      <span className="mr-1 font-bold text-slate-900">{ta.modalidad}:</span>
      <span className="rounded-full bg-white px-3 py-0.5 font-medium text-tinta-700 ring-1 ring-tinta-200">
        {actividad.enEquipo ? `👥 ${ta.equipo.opcion}` : `👤 ${ta.individual}`}
      </span>
    </p>
  );
}

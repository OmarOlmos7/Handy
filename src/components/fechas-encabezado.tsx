// Fechas en el encabezado de la hoja y de la ficha de instrucciones, entre el logo y la línea
// separadora: alta de la actividad (fecha y hora), entrega (fecha y hora de cierre) y modalidad.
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
  actividad: Pick<Actividad, "creadaEn" | "fechaAplicacion" | "envioHasta" | "enEquipo">;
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
      {/* A la derecha de la entrega: la modalidad (Individual o Equipo) con su contorno. */}
      <span className="inline-flex items-center gap-1.5">
        <strong className="font-semibold text-slate-800">{ta.modalidadCorta}:</strong>
        <span className="rounded-full bg-white px-2.5 py-px font-medium text-tinta-700 ring-1 ring-tinta-200">
          {actividad.enEquipo ? `👥 ${ta.equipo.opcion}` : `👤 ${ta.individual}`}
        </span>
      </span>
    </p>
  );
}


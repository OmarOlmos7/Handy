// Ruta de avance del proyecto: las etapas como cuadros de color, con la misma imagen que las
// unidades de la línea de tiempo del curso (la etapa de hoy en rojo, parpadeando; las completas con
// su paloma). Lo usan el alumno (su avance) y el profesor (el del grupo).
import type { ReactNode } from "react";
import type { Diccionario } from "@/lib/i18n/diccionario";
import { formato } from "@/lib/i18n/idiomas";
import { lineaTiempoProyecto } from "@/lib/linea-proyecto";
import type { PasoRuta } from "@/lib/proyectos";
import type { TipoEtapaProyecto } from "@/lib/tipos";
import { CuadrosEtapas } from "./cuadros-etapas";

export { Paloma } from "./cuadros-etapas";

const trazo = {
  width: 34,
  height: 34,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** Íconos de línea por tipo de etapa. */
export const ICONOS_ETAPA: Record<TipoEtapaProyecto, () => ReactNode> = {
  reporte: () => (
    <svg {...trazo}>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V2.8h6V4" />
      <path d="M8.5 10l1.2 1.2 2-2.2M14 10.5h2M8.5 15l1.2 1.2 2-2.2M14 15.5h2" />
    </svg>
  ),
  oral_grupal: () => (
    <svg {...trazo}>
      <rect x="9" y="2.5" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
    </svg>
  ),
  entrevista: () => (
    <svg {...trazo}>
      <path d="M3 5.5A2.5 2.5 0 0 1 5.5 3h8A2.5 2.5 0 0 1 16 5.5v4a2.5 2.5 0 0 1-2.5 2.5H8l-3.5 3v-3A2.5 2.5 0 0 1 3 9.5Z" />
      <path d="M19 9a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2v3l-3.5-3H11a2 2 0 0 1-2-2" />
    </svg>
  ),
  demostracion: () => (
    <svg {...trazo}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
      <circle cx="12" cy="12" r="6.3" />
    </svg>
  ),
};

/**
 * Ruta de avance: una etapa por cuadro. `enlace` hace de cada etapa un vínculo (por ejemplo, a su
 * evaluación) y `activa` resalta la etapa abierta. Con `hoy` se marca la etapa que se desarrolla.
 */
export function RutaProyecto({
  pasos,
  avanceTotal,
  t,
  locale,
  hoy,
  enlace,
  activa,
  nota,
  textoAvance,
}: {
  pasos: PasoRuta[];
  avanceTotal: number;
  t: Diccionario;
  locale: string;
  /** Fecha de hoy (AAAA-MM-DD) para pintar las etapas según el calendario. */
  hoy: string;
  enlace?: (etapaId: string) => string;
  activa?: string;
  nota?: string;
  /** Texto del avance de cada etapa ("Avance del grupo: {p} %"). */
  textoAvance?: string;
}) {
  const tr = t.proyecto.ruta;
  if (!pasos.length) return null;
  const completo = pasos.every((p) => p.avance >= 100);
  const linea = lineaTiempoProyecto(
    pasos.map((p) => p.etapa),
    hoy,
  );
  return (
    <figure>
      <figcaption className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-slate-800">{tr.titulo}</span>
        <span className={`text-sm font-semibold ${completo ? "text-blue-700" : "text-slate-600"}`}>{formato(tr.avance, { p: avanceTotal })}</span>
      </figcaption>
      {nota && <p className="mb-3 text-xs text-slate-500">{nota}</p>}
      <CuadrosEtapas
        t={t}
        locale={locale}
        textoAvance={textoAvance ?? tr.avance}
        etapas={pasos.map((p, i) => ({
          id: p.etapa.id,
          nombre: p.etapa.nombre,
          icono: ICONOS_ETAPA[p.etapa.tipo](),
          tiempo: linea?.etapas[i],
          avance: p.avance,
          detalle: `${t.proyecto.tipos[p.etapa.tipo]} · ${p.etapa.peso} %`,
          href: enlace?.(p.etapa.id),
          elegida: activa === p.etapa.id,
        }))}
      />
    </figure>
  );
}

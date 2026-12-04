import { Barra } from "@/components/ui";
import { COLOR_ETAPA, ETAPAS_CREAR } from "@/lib/perfil/crear";
import type { EtapaCrear } from "@/lib/tipos";

/** Barras del logro (0-100) en cada etapa del Modelo CREAR; las etapas sin evidencia van en gris. */
export function EtapasLogro({
  porEtapa,
  nombres,
  sinDatos,
  compacto = false,
  unaColumna = false,
  colores = false,
  referencia,
}: {
  porEtapa: Partial<Record<EtapaCrear, number>>;
  nombres: Record<EtapaCrear, { nombre: string }>;
  sinDatos: string;
  compacto?: boolean;
  /** Siempre en una columna (para espacios angostos). */
  unaColumna?: boolean;
  /** Barras con el color de cada etapa de la infografía CREAR (en vez del semáforo). */
  colores?: boolean;
  /** Si viene, dibuja una línea vertical en el 50 % con este texto como leyenda. */
  referencia?: string;
}) {
  return (
    <div>
      <dl className={`grid gap-x-4 ${compacto ? "gap-y-1" : "gap-y-2"} ${unaColumna ? "" : "sm:grid-cols-2"}`}>
        {ETAPAS_CREAR.map((e) => {
          const v = porEtapa[e];
          return (
            <div key={e} className="grid grid-cols-[7.5rem_1fr_2.75rem] items-center gap-2 text-sm">
              <dt className={v === undefined ? "text-slate-400" : "font-medium text-slate-700"}>{nombres[e].nombre}</dt>
              <dd className="contents">
                {colores || referencia ? (
                  <BarraEtapa valor={v} color={colores ? COLOR_ETAPA[e].barra : undefined} referencia={Boolean(referencia)} sinDatos={sinDatos} />
                ) : v === undefined ? (
                  <span className="h-2 rounded-full bg-slate-100" title={sinDatos} />
                ) : (
                  <Barra valor={v} />
                )}
                <span className={`text-right tabular-nums ${v === undefined ? "text-slate-400" : "font-semibold text-slate-900"}`}>{v === undefined ? "—" : `${v}%`}</span>
              </dd>
            </div>
          );
        })}
      </dl>
      {referencia && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
          <span aria-hidden className="inline-block h-3 border-l-2 border-dashed border-slate-500" />
          {referencia}
        </p>
      )}
    </div>
  );
}

/** Barra de una etapa con su color y, si se pide, la línea de referencia del 50 %. */
function BarraEtapa({ valor, color, referencia, sinDatos }: { valor?: number; color?: string; referencia: boolean; sinDatos: string }) {
  return (
    <div className="relative h-3" title={valor === undefined ? sinDatos : undefined}>
      <div className="absolute inset-x-0 top-0.5 h-2 overflow-hidden rounded-full bg-slate-100" role="presentation">
        {valor !== undefined && (
          <div
            className={`h-full rounded-full ${color ? "" : valor >= 85 ? "bg-acierto" : valor >= 70 ? "bg-amber-500" : "bg-error"}`}
            style={{ width: `${Math.max(2, valor)}%`, ...(color ? { background: color } : {}) }}
          />
        )}
      </div>
      {referencia && <span aria-hidden className="absolute inset-y-0 left-1/2 border-l-2 border-dashed border-slate-500" />}
    </div>
  );
}

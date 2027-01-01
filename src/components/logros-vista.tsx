// Vistas sin estado de insignias y puntos (sirven en páginas del servidor y en componentes cliente).
import { COLOR_NIVEL, DISPARADORES, MAX_NIVELES, NOMBRES_NIVEL, RANGOS, type Marcador } from "@/lib/logros";
import type { InsigniaCurso } from "@/lib/tipos";
import { GlifoLogro, Medalla } from "./iconos-logros";

/**
 * Matriz del curso: una fila por insignia y una columna por nivel (bronce, plata, oro, diamante) con
 * la meta y los puntos que da, como una tabla de "tareas de gamificación".
 */
export function MatrizInsignias({ insignias, oscura = true }: { insignias: InsigniaCurso[]; oscura?: boolean }) {
  return (
    <div className={`overflow-x-auto rounded-2xl ${oscura ? "bg-slate-900 text-white" : "bg-white ring-1 ring-slate-200"}`}>
      <table className="w-full min-w-[42rem] border-separate border-spacing-0 text-sm">
        <thead>
          <tr className={oscura ? "text-slate-300" : "text-slate-500"}>
            <th className="px-4 py-3 text-left text-xs font-semibold tracking-wide uppercase">Insignia</th>
            <th className="px-3 py-3 text-left text-xs font-semibold tracking-wide uppercase">Se gana con</th>
            {NOMBRES_NIVEL.slice(0, MAX_NIVELES).map((n, i) => (
              <th key={n} className="px-3 py-3 text-center text-xs font-semibold tracking-wide uppercase">
                <span className="inline-flex items-center gap-1">
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden>
                    <path d="m12 2 3 6.5 7 .9-5.1 4.8 1.3 7L12 17.8 5.8 21.2l1.3-7L2 9.4l7-.9Z" fill={COLOR_NIVEL[i]} />
                  </svg>
                  {n}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {insignias.map((ins) => (
            <tr key={ins.id} className={ins.activa ? "" : "opacity-40"}>
              <td className={`border-t px-4 py-2.5 ${oscura ? "border-white/10" : "border-slate-100"}`}>
                <span className="flex items-center gap-3">
                  <Medalla icono={ins.icono} color={ins.color} nivel={ins.niveles.length} niveles={1} tamano="chica" />
                  <span className="min-w-0">
                    <span className="block font-semibold">{ins.nombre}</span>
                    <span className={`block text-xs ${oscura ? "text-slate-400" : "text-slate-500"}`}>{ins.activa ? ins.lema : "Apagada"}</span>
                  </span>
                </span>
              </td>
              <td className={`border-t px-3 py-2.5 text-xs ${oscura ? "border-white/10 text-slate-300" : "border-slate-100 text-slate-600"}`}>
                {DISPARADORES[ins.disparador].nombre}
                {ins.disparador === "excelentes" ? ` ≥ ${ins.umbral ?? 90} %` : ""}
              </td>
              {Array.from({ length: MAX_NIVELES }, (_, i) => {
                const n = ins.niveles[i];
                return (
                  <td key={i} className={`border-t px-3 py-2.5 text-center ${oscura ? "border-white/10" : "border-slate-100"}`}>
                    {n ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="font-semibold tabular-nums">{n.meta}</span>
                        <span className={oscura ? "text-slate-500" : "text-slate-400"}>—</span>
                        <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-full px-1.5 text-xs font-bold tabular-nums text-white" style={{ background: COLOR_NIVEL[i] }}>
                          {n.puntos}
                        </span>
                      </span>
                    ) : (
                      <span className={oscura ? "text-slate-600" : "text-slate-300"}>·</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`px-4 pb-3 text-xs ${oscura ? "text-slate-400" : "text-slate-500"}`}>Cada nivel: meta (veces) — puntos que da al alcanzarla.</p>
    </div>
  );
}

/** Rango del alumno con barra hacia el siguiente. */
export function TarjetaRango({ marcador, compacta = false }: { marcador: Marcador; compacta?: boolean }) {
  const r = marcador.rango;
  const s = r.siguiente;
  const pct = s ? Math.round(((marcador.puntos.ganados - r.desde) / (s.desde - r.desde)) * 100) : 100;
  return (
    <div className={`rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-white shadow-md ${compacta ? "p-3" : "p-5"}`}>
      <div className="flex items-center gap-3">
        <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-white/25 ring-2 ring-white/60 ${compacta ? "h-10 w-10" : "h-14 w-14"}`}>
          <GlifoLogro icono={r.icono} className={compacta ? "h-6 w-6" : "h-8 w-8"} />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-white/80 uppercase">Rango {r.indice + 1} de {RANGOS.length}</p>
          <p className={`font-extrabold leading-tight ${compacta ? "text-lg" : "text-2xl"}`}>{r.nombre}</p>
        </div>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/30">
        <div className="h-full rounded-full bg-white" style={{ width: `${Math.max(3, Math.min(100, pct))}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-white/90">{s ? `${s.desde - marcador.puntos.ganados} puntos para «${s.nombre}»` : "¡Rango máximo! Eres leyenda de la manada."}</p>
    </div>
  );
}

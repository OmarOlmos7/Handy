"use client";

// Histograma de calificaciones de la actividad por versión: eje x, la escala de calificaciones en
// tramos; eje y, la frecuencia (cuántas veces se obtuvo una calificación en el tramo), con una
// barra apilada por color de versión. Si hubo más de un intento, un basculante cambia entre la
// calificación final de cada alumno y todos los intentos. Los números llegan calculados del
// servidor (lib/histograma-versiones.ts).
import { useState } from "react";
import { Basculante } from "@/components/basculante";
import type { HistogramaVersiones, ModoHistograma } from "@/lib/histograma-versiones";
import { formato } from "@/lib/i18n/idiomas";

export interface TextosHistogramaVersiones {
  final: string;
  todos: string;
  frecuencia: string;
  calificacion: string;
  version: string;
  resumen: string;
  sinDatos: string;
}

/** Un color por versión (A, B, C…), distinguibles entre sí. */
export const COLORES_VERSION = ["#3b6ef6", "#f59e0b", "#14b8a6", "#8b5cf6", "#ec4899", "#0ea5e9", "#84cc16", "#64748b"];

/** Marcas enteras del eje y (0 … máximo) sin amontonarse. */
function marcasEje(maximo: number): number[] {
  const tope = Math.max(1, maximo);
  const paso = Math.max(1, Math.ceil(tope / 5));
  const ultimo = Math.ceil(tope / paso) * paso;
  return Array.from({ length: ultimo / paso + 1 }, (_, i) => i * paso);
}

export function HistogramaVersionesGrafica({
  final,
  todos,
  conIntentos,
  tx,
}: {
  final: HistogramaVersiones;
  todos: HistogramaVersiones;
  /** true si algún alumno hizo más de un intento (muestra el basculante). */
  conIntentos: boolean;
  tx: TextosHistogramaVersiones;
}) {
  const [modo, setModo] = useState<ModoHistograma>("final");
  const h = modo === "todos" && conIntentos ? todos : final;
  const marcas = marcasEje(h.maximo);
  const tope = marcas[marcas.length - 1];
  const color = (letra: string) => COLORES_VERSION[Math.max(0, h.letras.indexOf(letra)) % COLORES_VERSION.length];
  const numero = (n: number) => (h.escala === 100 ? String(Math.round(n)) : n.toFixed(1));
  const etiquetaTramo = (desde: number, hasta: number, ultimo: boolean) =>
    `${numero(desde)}–${ultimo ? numero(hasta) : h.escala === 100 ? numero(hasta - 1) : (hasta - 0.1).toFixed(1)}`;

  return (
    <div>
      {conIntentos && (
        <div className="mb-4">
          <Basculante
            etiqueta={tx.calificacion}
            valor={modo}
            onCambio={setModo}
            opciones={[
              { valor: "final", texto: tx.final },
              { valor: "todos", texto: tx.todos },
            ]}
          />
        </div>
      )}
      {h.maximo === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500">{tx.sinDatos}</p>
      ) : (
        <div className="overflow-x-auto">
          <div className="relative min-w-[30rem] pt-3 pb-10 pl-12">
            {/* Título del eje y, girado a la izquierda */}
            <span className="absolute top-32 left-0 -translate-x-1/3 -rotate-90 text-[11px] font-medium text-slate-500">{tx.frecuencia}</span>
            <div className="relative h-60 border-b border-l border-slate-300" role="img" aria-label={`${tx.calificacion} / ${tx.frecuencia}`}>
              {marcas.map((m) => (
                <div key={m} className="pointer-events-none absolute inset-x-0 border-t border-slate-100" style={{ bottom: `${(m / tope) * 100}%` }}>
                  <span className="absolute -left-7 -translate-y-1/2 text-[10px] tabular-nums text-slate-400">{m}</span>
                </div>
              ))}
              <div className="absolute inset-0 flex items-end gap-1 px-1 sm:gap-1.5">
                {h.tramos.map((t, i) => (
                  <div key={t.desde} className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end">
                    {t.total > 0 && (
                      <span className="absolute w-full text-center text-[11px] font-semibold tabular-nums text-slate-700" style={{ bottom: `calc(${(t.total / tope) * 100}% + 2px)` }}>
                        {t.total}
                      </span>
                    )}
                    <div className="flex w-full flex-col-reverse overflow-hidden rounded-t-md" style={{ height: `${(t.total / tope) * 100}%` }}>
                      {h.letras.map((l) =>
                        t.porVersion[l] > 0 ? (
                          <div
                            key={l}
                            title={`${formato(tx.version, { l })} · ${etiquetaTramo(t.desde, t.hasta, i === 9)}: ${t.porVersion[l]}`}
                            className="min-h-[2px] border-t border-white/70"
                            style={{ height: `${(t.porVersion[l] / t.total) * 100}%`, backgroundColor: color(l) }}
                          />
                        ) : null,
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-1.5 flex gap-1 px-1 sm:gap-1.5">
              {h.tramos.map((t, i) => (
                <span key={t.desde} className="min-w-0 flex-1 text-center text-[10px] leading-tight tabular-nums text-slate-500">
                  {etiquetaTramo(t.desde, t.hasta, i === 9)}
                </span>
              ))}
            </div>
            <p className="absolute right-0 bottom-2 left-12 text-center text-[11px] font-medium text-slate-500">{tx.calificacion}</p>
          </div>
        </div>
      )}
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-600">
        {h.resumen.map((r) => (
          <li key={r.letra} className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded" style={{ backgroundColor: color(r.letra) }} aria-hidden />
            <span className="font-semibold text-slate-800">{formato(tx.version, { l: r.letra })}</span>
            <span>{formato(tx.resumen, { n: r.resultados, p: numero(r.promedio) })}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

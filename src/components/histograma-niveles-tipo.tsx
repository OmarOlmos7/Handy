"use client";

// Histograma de barras apiladas del tablero del grupo: una barra por tipo de actividad, sobre
// 100 %, con el porcentaje de calificaciones en cada nivel de desempeño de la configuración del
// profesor, la línea de meta y un basculante "Por unidad" / "Todas las actividades".
// Los números llegan calculados del servidor (lib/analiticas.ts → nivelesPorTipo).
import { useState } from "react";
import { Basculante } from "@/components/basculante";
import type { NivelesTipo } from "@/lib/analiticas";
import type { NivelReporte } from "@/lib/configuracion";
import { formato } from "@/lib/i18n/idiomas";

export interface TextosHistogramaTipo {
  porUnidad: string;
  todasActividades: string;
  unidadSel: string;
  meta: string;
  aprueba: string;
  ejeHisto: string;
  sinUnidad: string;
  sinDatos: string;
  tramoHisto: string;
  mostrarHisto: string;
}

const MARCAS = [0, 20, 40, 60, 80, 100];

export function HistogramaNivelesTipo({
  todas,
  unidades,
  unidadInicial,
  niveles,
  meta,
  tx,
}: {
  todas: NivelesTipo[];
  /** Unidades del temario del curso, en orden; vacío si el curso no tiene temario. */
  unidades: { nombre: string; filas: NivelesTipo[] }[];
  /** Índice de la unidad que se muestra primero al elegir "Por unidad". */
  unidadInicial: number;
  /** Niveles de Superior a Bajo, con su nombre (y rango) y color. */
  niveles: { clave: NivelReporte; nombre: string; color: string }[];
  /** Meta en % de calificaciones aprobatorias (línea roja). */
  meta: number;
  tx: TextosHistogramaTipo;
}) {
  const hayUnidades = unidades.length > 0;
  const [modo, setModo] = useState<"todas" | "unidad">("todas");
  const [unidad, setUnidad] = useState(Math.min(Math.max(unidadInicial, 0), Math.max(unidades.length - 1, 0)));
  const filas = modo === "unidad" && hayUnidades ? unidades[unidad].filas : todas;
  // De abajo hacia arriba: Superior, Alto, Medio, Bajo (lo mejor queda en la base).
  const apilado = niveles;

  return (
    <div>
      {hayUnidades && (
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <Basculante
            etiqueta={tx.mostrarHisto}
            valor={modo}
            onCambio={setModo}
            opciones={[
              { valor: "unidad", texto: tx.porUnidad },
              { valor: "todas", texto: tx.todasActividades },
            ]}
          />
          {modo === "unidad" && (
            <label className="min-w-0 max-w-full text-sm font-medium text-slate-700">
              {tx.unidadSel}
              <select
                value={unidad}
                onChange={(e) => setUnidad(Number(e.target.value))}
                className="mt-1 block w-full max-w-72 truncate rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-tinta-500 focus:outline-none"
              >
                {unidades.map((u, i) => (
                  <option key={u.nombre} value={i}>
                    {u.nombre}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}

      {filas.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500">{modo === "unidad" ? tx.sinUnidad : tx.sinDatos}</p>
      ) : (
        <div className="overflow-x-auto">
          <div className="pl-10" style={{ minWidth: `${Math.max(16, filas.length * 5)}rem` }}>
            <p className="-ml-10 mb-2 text-[11px] font-medium text-slate-500">{tx.ejeHisto}</p>
            <div className="relative mt-10 h-64 border-b border-l border-slate-300">
              {MARCAS.map((m) => (
                <div key={m} className="pointer-events-none absolute inset-x-0 border-t border-slate-100" style={{ bottom: `${m}%` }}>
                  <span className="absolute -left-9 -translate-y-1/2 text-[10px] tabular-nums text-slate-400">{m}%</span>
                </div>
              ))}
              <div className="absolute inset-0 flex items-end gap-2 px-2 sm:gap-4">
                {filas.map((f) => (
                  <div key={f.nombre} className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end">
                    <span
                      className={`absolute bottom-full mb-1 w-full text-center text-[11px] leading-tight font-semibold tabular-nums ${f.aprobacion >= meta ? "text-green-700" : "text-red-700"}`}
                    >
                      {formato(tx.aprueba, { n: f.aprobacion })}
                    </span>
                    <div className="flex h-full w-full max-w-16 flex-col-reverse overflow-hidden rounded-t-md">
                      {apilado.map((n) =>
                        f.conteo[n.clave] > 0 ? (
                          <div
                            key={n.clave}
                            title={formato(tx.tramoHisto, { tipo: f.nombre, nivel: n.nombre, p: f.porcentaje[n.clave], n: f.conteo[n.clave] })}
                            className="flex min-h-[2px] items-center justify-center border-t border-white/70 text-[10px] font-semibold tabular-nums text-white"
                            style={{ height: `${(f.conteo[n.clave] / f.total) * 100}%`, backgroundColor: n.color }}
                          >
                            {f.porcentaje[n.clave] >= 8 ? `${f.porcentaje[n.clave]}%` : ""}
                          </div>
                        ) : null,
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {/* Línea de meta */}
              <div className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-red-500" style={{ bottom: `${meta}%` }} aria-hidden>
                <span className="absolute -top-5 right-0 rounded bg-white/90 px-1 text-[10px] font-semibold text-red-600">
                  {formato(tx.meta, { n: meta })}
                </span>
              </div>
            </div>
            <div className="mt-1.5 flex gap-2 px-2 sm:gap-4">
              {filas.map((f) => (
                <span key={f.nombre} className="min-w-0 flex-1 truncate text-center text-xs font-medium text-slate-600" title={f.nombre}>
                  {f.nombre}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        {niveles.map((n) => (
          <li key={n.clave} className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded" style={{ backgroundColor: n.color }} aria-hidden /> {n.nombre}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed border-red-500" aria-hidden /> {formato(tx.meta, { n: meta })}
        </li>
      </ul>
    </div>
  );
}

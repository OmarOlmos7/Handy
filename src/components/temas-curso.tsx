// Actividades de una unidad en la vista del curso (pedido de Omar, 2026-12-12): primero el título de
// cada tema; dentro, cada subtema como menú desplegable con sus actividades en orden de fecha (la que
// trae de la planeación didáctica o la que cambió el profesor). Sin agrupar por tipo: cada actividad
// lleva el ícono de su tipo.
import type { ReactNode } from "react";
import type { TemaCurso } from "@/lib/planeacion";
import { ZonaSoltar } from "./zona-soltar";

interface Textos {
  general: string;
  otras: string;
  n: (n: number) => string;
}

function Desplegable<A>({
  titulo,
  numero,
  items,
  fila,
  textos,
  destino,
}: {
  titulo: string;
  numero?: string;
  items: A[];
  fila: (a: A) => ReactNode;
  textos: Textos;
  /** Donde queda una actividad que se suelta aquí. */
  destino?: { unidad: number; tema: number; subtema: number };
}) {
  const bloque = (
    <details open={items.length > 0} className="group/sub border-t border-slate-100">
      <summary className="flex cursor-pointer list-none items-center gap-2 py-2 pr-5 pl-8 text-sm hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-slate-400 transition group-open/sub:rotate-90">
          ▸
        </span>
        {numero && <span className="rounded-full bg-tinta-100 px-1.5 text-[11px] font-semibold text-tinta-800 tabular-nums">{numero}</span>}
        <span className="font-medium text-slate-800">{titulo}</span>
        <span className="text-xs text-slate-400">· {textos.n(items.length)}</span>
      </summary>
      {items.length > 0 && <ul className="divide-y divide-slate-100 pl-4">{items.map(fila)}</ul>}
    </details>
  );
  return destino && destino.unidad >= 0 ? <ZonaSoltar {...destino}>{bloque}</ZonaSoltar> : bloque;
}

export function TemasDeUnidad<A>({
  unidad,
  porTema,
  items,
  fila,
  textos,
}: {
  /** Índice de la unidad (-1 = sin unidad del temario). */
  unidad: number;
  porTema: { temas: TemaCurso<A>[]; otras: A[] } | null;
  /** Sin unidad del temario: la lista tal cual. */
  items: A[];
  fila: (a: A) => ReactNode;
  textos: Textos;
}) {
  if (!porTema) return <ul className="divide-y divide-slate-100">{items.map(fila)}</ul>;
  return (
    <div>
      {porTema.temas.map((tema) => (
        <div key={tema.indice}>
          {tema.subtemas.length === 0 ? (
            // Tema sin subtemas: él mismo es el desplegable con sus actividades (pedido de Omar,
            // 2026-12-12: poder plegarlas para una vista más simple). Soltar aquí = este tema.
            <ZonaSoltar unidad={unidad} tema={tema.indice}>
              <details open={tema.general.length > 0} className="group/tema border-t border-slate-200">
                <summary className="flex cursor-pointer list-none items-center gap-2 bg-slate-50 px-5 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100 [&::-webkit-details-marker]:hidden">
                  <span aria-hidden className="font-normal text-slate-400 transition group-open/tema:rotate-90">
                    ▸
                  </span>
                  {tema.numero && <span className="rounded-full bg-tinta-100 px-1.5 text-[11px] font-semibold text-tinta-800 tabular-nums">{tema.numero}</span>}
                  {tema.nombre}
                  <span className="text-xs font-normal text-slate-400">· {textos.n(tema.general.length)}</span>
                </summary>
                {tema.general.length > 0 && <ul className="divide-y divide-slate-100 pl-4">{tema.general.map(fila)}</ul>}
              </details>
            </ZonaSoltar>
          ) : (
            <>
              {/* Título del tema (soltar aquí = el tema en general). */}
              <ZonaSoltar unidad={unidad} tema={tema.indice} className="flex items-center gap-2 border-t border-slate-200 bg-slate-50 px-5 py-2 text-sm font-semibold text-slate-900">
                {tema.numero && <span className="rounded-full bg-tinta-100 px-1.5 text-[11px] font-semibold text-tinta-800 tabular-nums">{tema.numero}</span>}
                {tema.nombre}
              </ZonaSoltar>
              {tema.general.length > 0 && <Desplegable titulo={textos.general} items={tema.general} fila={fila} textos={textos} destino={{ unidad, tema: tema.indice, subtema: -1 }} />}
              {tema.subtemas.map((s) => (
                <Desplegable key={s.indice} titulo={s.nombre} numero={s.numero} items={s.items} fila={fila} textos={textos} destino={{ unidad, tema: tema.indice, subtema: s.indice }} />
              ))}
            </>
          )}
        </div>
      ))}
      {porTema.otras.length > 0 && <Desplegable titulo={textos.otras} items={porTema.otras} fila={fila} textos={textos} />}
    </div>
  );
}

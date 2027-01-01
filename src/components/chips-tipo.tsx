"use client";

// Chips de "Tipo de actividad" con su ícono ilustrativo. Los chips de contenido y de proyecto (si se
// indican) van al final: convierten el alta en una actividad de contenido (material anexo e
// instrucciones) o en un proyecto por etapas con varios evaluadores.
import { useId, useState } from "react";
import { esEtiquetaContenido, esEtiquetaProyecto, iconoTipoActividad } from "@/lib/iconos-tipo";

export function ChipsTipo({
  tipos,
  valor,
  onCambiar,
  contenido,
  proyecto,
}: {
  tipos: string[];
  valor: string;
  onCambiar: (v: string) => void;
  /** Nombre del tipo "Contenido" en el idioma de la pantalla; sin valor, no se muestra. */
  contenido?: string;
  /** Nombre del tipo "Proyecto" (evaluación por etapas con varios profesores); sin valor, no se muestra. */
  proyecto?: string;
}) {
  const especiales = [contenido, proyecto].filter((x): x is string => !!x);
  const lista = [
    ...tipos.filter(
      (e) =>
        !(contenido && esEtiquetaContenido(e)) &&
        !(proyecto && esEtiquetaProyecto(e)) &&
        !especiales.some((x) => x.toLowerCase() === e.toLowerCase()),
    ),
    ...especiales,
  ];
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {lista.map((e) => {
        const activo = valor.trim().toLowerCase() === e.toLowerCase();
        const esContenido = e === contenido || e === proyecto;
        return (
          <button
            key={e}
            type="button"
            aria-pressed={activo}
            onClick={() => onCambiar(activo ? "" : e)}
            className={`inline-flex items-center gap-1.5 rounded-full py-1 pr-3 pl-2 text-xs font-medium transition ${
              activo
                ? "bg-slate-800 text-white"
                : esContenido
                  ? "bg-tinta-50 text-tinta-700 ring-1 ring-tinta-200 hover:bg-tinta-100"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <span aria-hidden className={`grid h-5 w-5 place-items-center rounded-full text-[13px] leading-none ${activo ? "bg-white/15" : "bg-white shadow-sm"}`}>
              {iconoTipoActividad(e)}
            </span>
            {e}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Selector de "Tipo de actividad" como barra de botones con ícono (como el botón basculante): los
 * tipos de siempre, los del curso, Contenido y Proyecto, y al final "Nueva" para escribir otro.
 * Se acomoda en varios renglones si no cabe, sin pasar del ancho de la página.
 */
export function BarraTipos({
  tipos,
  valor,
  onCambiar,
  contenido,
  proyecto,
  etiqueta,
  textoNueva,
  textoAgregar,
  textoNuevaPlaceholder,
  maximo,
  ayuda,
}: {
  tipos: string[];
  valor: string;
  onCambiar: (v: string) => void;
  contenido?: string;
  proyecto?: string;
  etiqueta: string;
  textoNueva: string;
  textoAgregar: string;
  textoNuevaPlaceholder: string;
  maximo: number;
  ayuda?: string;
}) {
  const [propias, setPropias] = useState<string[]>([]);
  const [escribiendo, setEscribiendo] = useState(false);
  const [nueva, setNueva] = useState("");
  const id = useId();
  const especiales = [contenido, proyecto].filter((x): x is string => !!x);
  const base = [...tipos, ...propias];
  const lista = [
    ...base.filter(
      (e, i) =>
        !(contenido && esEtiquetaContenido(e)) &&
        !(proyecto && esEtiquetaProyecto(e)) &&
        !especiales.some((x) => x.toLowerCase() === e.toLowerCase()) &&
        base.findIndex((x) => x.toLowerCase() === e.toLowerCase()) === i,
    ),
    ...especiales,
  ];
  // Un tipo escrito a mano que no está en la lista (p. ej. al volver atrás) también se muestra.
  if (valor.trim() && !lista.some((e) => e.toLowerCase() === valor.trim().toLowerCase())) lista.splice(lista.length - especiales.length, 0, valor.trim());
  const agregar = () => {
    const limpio = nueva.trim().slice(0, maximo);
    if (!limpio) return;
    setPropias((xs) => (xs.some((x) => x.toLowerCase() === limpio.toLowerCase()) ? xs : [...xs, limpio]));
    onCambiar(limpio);
    setNueva("");
    setEscribiendo(false);
  };
  return (
    <div>
      <p id={id} className="text-sm font-medium text-slate-700">
        {etiqueta}
      </p>
      <input type="hidden" name="etiqueta" value={valor} />
      <div role="radiogroup" aria-labelledby={id} className="mt-1 flex flex-wrap gap-1 rounded-[1.4rem] bg-tinta-600 p-1 shadow-sm">
        {lista.map((e) => {
          const activo = valor.trim().toLowerCase() === e.toLowerCase();
          return (
            <button
              key={e}
              type="button"
              role="radio"
              aria-checked={activo}
              onClick={() => onCambiar(activo ? "" : e)}
              className={`inline-flex min-w-0 flex-auto items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                activo ? "bg-white text-tinta-700 shadow" : "text-white/90 hover:bg-white/15 hover:text-white"
              }`}
            >
              <span aria-hidden className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[13px] leading-none ${activo ? "bg-tinta-50" : "bg-white/90"}`}>
                {iconoTipoActividad(e)}
              </span>
              <span className="truncate">{e}</span>
            </button>
          );
        })}
        <button
          type="button"
          aria-expanded={escribiendo}
          onClick={() => setEscribiendo((v) => !v)}
          className="inline-flex flex-auto items-center justify-center gap-1.5 rounded-full border border-dashed border-white/60 px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-white hover:bg-white/15"
        >
          <span aria-hidden className="text-base leading-none">＋</span>
          {textoNueva}
        </button>
      </div>
      {escribiendo && (
        <div className="mt-2 flex max-w-md gap-2">
          <input
            autoFocus
            value={nueva}
            maxLength={maximo}
            onChange={(e) => setNueva(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                agregar();
              }
              if (e.key === "Escape") setEscribiendo(false);
            }}
            placeholder={textoNuevaPlaceholder}
            aria-label={textoNuevaPlaceholder}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          <button type="button" onClick={agregar} className="rounded-lg bg-tinta-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-tinta-700">
            {textoAgregar}
          </button>
        </div>
      )}
      {ayuda && <span className="mt-1 block text-xs text-slate-500">{ayuda}</span>}
    </div>
  );
}

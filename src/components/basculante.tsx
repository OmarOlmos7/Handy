"use client";

// Botón basculante (segmentado) de 2 o 3 opciones: una píldora azul con la opción elegida en
// blanco y una paloma. Son botones (no radios ocultos), así que elegir una opción no mueve la
// página. Con `nombre`, manda el valor en el formulario con un campo oculto.
import { useId, type KeyboardEvent, type ReactNode } from "react";

export interface OpcionBasculante<T extends string | boolean> {
  valor: T;
  texto: string;
  icono?: ReactNode;
  /** Explicación corta (aparece al pasar el cursor). */
  ayuda?: string;
}

export function Basculante<T extends string | boolean>({
  etiqueta,
  opciones,
  valor,
  onCambio,
  nombre,
  ayuda,
  className = "",
  ancho = false,
  envolver = false,
}: {
  etiqueta: string;
  opciones: OpcionBasculante<T>[];
  valor: T;
  onCambio: (v: T) => void;
  /** Nombre del campo del formulario (valor como texto). */
  nombre?: string;
  /** Texto debajo del botón (p. ej. la explicación de la opción elegida). */
  ayuda?: ReactNode;
  className?: string;
  /** Ocupa todo el ancho disponible, con las opciones del mismo tamaño. */
  ancho?: boolean;
  /** Con muchas opciones, pasa a otro renglón en lugar de salirse (p. ej. la lista de cursos). */
  envolver?: boolean;
}) {
  const id = useId();
  const i = opciones.findIndex((o) => o.valor === valor);
  // Flechas izquierda y derecha para cambiar de opción, como en un grupo de radios.
  const teclas = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const sig = (i + (e.key === "ArrowRight" ? 1 : -1) + opciones.length) % opciones.length;
    onCambio(opciones[sig].valor);
    (e.currentTarget.querySelectorAll("button")[sig] as HTMLButtonElement | undefined)?.focus({ preventScroll: true });
  };
  return (
    <div className={`min-w-0 ${className}`}>
      <p id={id} className="text-sm font-medium text-slate-700">
        {etiqueta}
      </p>
      {nombre && <input type="hidden" name={nombre} value={String(valor)} />}
      <div
        role="radiogroup"
        aria-labelledby={id}
        onKeyDown={teclas}
        className={`mt-1 gap-1 bg-tinta-600 p-1 shadow-sm ${envolver ? "rounded-3xl flex-wrap" : "rounded-full"} ${ancho ? "flex w-full" : "inline-flex max-w-full"}`}
      >
        {opciones.map((o, k) => {
          const activa = k === i;
          return (
            <button
              key={String(o.valor)}
              type="button"
              role="radio"
              aria-checked={activa}
              tabIndex={activa || (i < 0 && k === 0) ? 0 : -1}
              title={o.ayuda}
              onClick={() => onCambio(o.valor)}
              className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                ancho ? "flex-1" : ""
              } ${activa ? "bg-white text-tinta-700 shadow" : "text-white/90 hover:bg-white/15 hover:text-white"}`}
            >
              {activa ? (
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              ) : (
                o.icono && <span aria-hidden className="shrink-0">{o.icono}</span>
              )}
              <span className="truncate">{o.texto}</span>
            </button>
          );
        })}
      </div>
      {ayuda && <div className="mt-1 text-xs text-slate-500">{ayuda}</div>}
    </div>
  );
}

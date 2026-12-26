"use client";

// Grupo de la franja izquierda condensado en una cuadrícula de íconos (4 por renglón), con el nombre
// del botón en un globo al pasar el cursor o al enfocarlo con el teclado (pedido de Omar, 2026-12-12).
import Link from "next/link";
import type { ReactNode } from "react";

export interface IconoCuadricula {
  href: string;
  texto: string;
  icono: ReactNode;
  activo: boolean;
  /** Botón azul (p. ej. Nueva actividad). */
  destacado?: boolean;
  /** Número del aviso rojo sobre el ícono. */
  aviso?: number;
  /** Texto del aviso para lectores de pantalla. */
  avisoTexto?: string;
  /** Columna (1-4) donde empieza este ícono en la cuadrícula, dejando huecos antes. */
  columna?: number;
  /** Solo en su renglón y centrado en la franja. */
  centrado?: boolean;
  /** Marca para la guía de primer ingreso (`data-guia`). */
  guia?: string;
}

export function CuadriculaIconos({
  iconos,
  etiqueta,
  centrar = false,
}: {
  iconos: IconoCuadricula[];
  etiqueta?: string;
  /** El renglón incompleto (p. ej. 2 íconos) va centrado en la franja (pedido de Omar, 2026-12-13). */
  centrar?: boolean;
}) {
  const completos = Math.floor(iconos.length / 4) * 4;
  const resto = iconos.length - completos;
  return (
    <div
      role={etiqueta ? "group" : undefined}
      aria-label={etiqueta}
      className={centrar ? "flex flex-wrap justify-center gap-1 px-1" : "grid grid-cols-4 gap-1 px-1"}
    >
      {iconos.map((e, i) => {
        // El globo no se sale de la franja: alineado a la izquierda en la 1.ª columna y a la derecha en la 4.ª.
        // Centrado, el último renglón se recorre medio hueco por cada ícono que falta.
        const columna = e.centrado && !centrar ? 1.5 : e.columna && !centrar ? e.columna - 1 : centrar && i >= completos ? (4 - resto) / 2 + (i - completos) : i % 4;
        const lado = columna < 1 ? "left-0" : columna >= 3 ? "right-0" : "left-1/2 -translate-x-1/2";
        return (
          <Link
            key={`${i}-${e.href}`}
            href={e.href}
            data-guia={e.guia}
            aria-label={e.avisoTexto ? `${e.texto} · ${e.avisoTexto}` : e.texto}
            aria-current={e.activo ? "page" : undefined}
            style={
              e.centrado && !centrar
                ? { gridColumn: "1 / -1", justifySelf: "center", width: "calc((100% - 0.75rem) / 4)" }
                : e.columna && !centrar
                  ? { gridColumnStart: e.columna }
                  : undefined
            }
            className={`group relative flex h-10 items-center${centrar ? " w-[calc((100%-0.75rem)/4)]" : ""} justify-center rounded-lg ${
              e.destacado
                ? `bg-tinta-600 text-white shadow-sm hover:bg-tinta-700 ${e.activo ? "ring-2 ring-tinta-300" : ""}`
                : e.activo
                  ? "bg-tinta-50 text-tinta-700 ring-1 ring-tinta-200"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <span className="relative flex">
              {e.icono}
              {!!e.aviso && (
                <span aria-hidden className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-none font-bold text-white ring-2 ring-white">
                  {e.aviso > 9 ? "9+" : e.aviso}
                </span>
              )}
            </span>
            <span
              role="tooltip"
              className={`pointer-events-none absolute top-full z-40 mt-1 hidden whitespace-nowrap rounded-md bg-slate-800 px-2 py-1 text-xs font-medium text-white shadow-lg group-hover:block group-focus-visible:block ${lado}`}
            >
              {e.texto}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

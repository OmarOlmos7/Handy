"use client";

// Corredera horizontal al estilo de las redes sociales (pedido de Omar, 2026-12-14): una fila de
// postales que se desliza con el dedo (o con la rueda / el panel táctil), se acomoda sola en cada
// postal (scroll snap), y en la computadora tiene flechas a los lados. Abajo, puntos que dicen en qué
// parte de la fila vas. Los bordes se desvanecen cuando hay más postales escondidas.
import { Children, useCallback, useEffect, useRef, useState } from "react";
import { useTextos } from "./proveedor-textos";

export function Corredera({
  children,
  etiqueta,
  inicio,
  separacion = "gap-3",
  claseItem = "",
  className = "",
}: {
  children: React.ReactNode;
  /** Nombre de la fila para los lectores de pantalla. */
  etiqueta: string;
  /** Postal que se muestra al entrar (por ejemplo, la unidad de hoy). */
  inicio?: number;
  separacion?: string;
  /** Clases de cada casilla (p. ej. un ancho fijo para tarjetas que llenan su casilla). */
  claseItem?: string;
  className?: string;
}) {
  const tc = useTextos().t.alumno.cursos;
  const fila = useRef<HTMLOListElement>(null);
  const [lados, setLados] = useState({ izq: false, der: false });
  const [paginas, setPaginas] = useState({ total: 1, actual: 0 });
  const postales = Children.toArray(children);

  const medir = useCallback(() => {
    const el = fila.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setLados({ izq: el.scrollLeft > 4, der: el.scrollLeft < max - 4 });
    const total = max > 4 ? Math.ceil(el.scrollWidth / el.clientWidth) : 1;
    const actual = max > 4 ? Math.round((el.scrollLeft / max) * (total - 1)) : 0;
    setPaginas((p) => (p.total === total && p.actual === actual ? p : { total, actual }));
  }, []);

  useEffect(() => {
    const el = fila.current;
    if (!el) return;
    // Al entrar, la postal pedida queda a la vista (sin mover la página hacia arriba o abajo).
    if (inicio !== undefined && inicio > 0) {
      const postal = el.children[inicio] as HTMLElement | undefined;
      if (postal) el.scrollLeft = Math.max(0, postal.offsetLeft - el.offsetLeft - 16);
    }
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, [inicio, medir]);

  function mover(sentido: 1 | -1) {
    const el = fila.current;
    if (!el) return;
    el.scrollBy({ left: sentido * Math.max(200, el.clientWidth * 0.8), behavior: "smooth" });
  }

  const flecha =
    "absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-lg ring-1 ring-slate-200 backdrop-blur transition hover:scale-105 hover:text-tinta-700 focus-visible:outline-2 focus-visible:outline-tinta-500 sm:flex";

  return (
    <div className={`relative ${className}`}>
      <ol
        ref={fila}
        aria-label={etiqueta}
        onScroll={medir}
        className={`flex snap-x snap-mandatory scroll-px-4 overflow-x-auto overscroll-x-contain scroll-smooth px-1 pt-2 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${separacion}`}
      >
        {postales.map((p, i) => (
          <li key={i} className={`flex shrink-0 snap-start ${claseItem}`}>
            {p}
          </li>
        ))}
      </ol>
      {/* Bordes desvanecidos: avisan que la fila sigue. */}
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[var(--fondo-corredera,#f6f7f9)] to-transparent transition-opacity ${lados.izq ? "opacity-100" : "opacity-0"}`}
      />
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[var(--fondo-corredera,#f6f7f9)] to-transparent transition-opacity ${lados.der ? "opacity-100" : "opacity-0"}`}
      />
      {lados.izq && (
        <button type="button" onClick={() => mover(-1)} aria-label={tc.correderaAnterior} className={`${flecha} -left-3`}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m15 5-7 7 7 7" />
          </svg>
        </button>
      )}
      {lados.der && (
        <button type="button" onClick={() => mover(1)} aria-label={tc.correderaSiguiente} className={`${flecha} -right-3`}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m9 5 7 7-7 7" />
          </svg>
        </button>
      )}
      {paginas.total > 1 && (
        <div aria-hidden className="flex justify-center gap-1.5">
          {Array.from({ length: paginas.total }, (_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${i === paginas.actual ? "w-5 bg-tinta-600" : "w-1.5 bg-slate-300"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Encabezado de una fila de postales: ícono en burbuja de color, título, cuántas hay y una nota. */
export function EncabezadoCorredera({
  icono,
  titulo,
  cuenta,
  tonoCuenta = "bg-slate-100 text-slate-600",
  degradado = "from-tinta-500 to-tinta-700",
  nota,
  id,
  children,
}: {
  icono: React.ReactNode;
  titulo: React.ReactNode;
  cuenta?: number;
  tonoCuenta?: string;
  degradado?: string;
  nota?: React.ReactNode;
  id?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-lg text-white shadow-sm ${degradado}`}>
        {icono}
      </span>
      <h2 id={id} className="text-lg font-bold tracking-tight text-slate-900">
        {titulo}
      </h2>
      {cuenta !== undefined && <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${tonoCuenta}`}>{cuenta}</span>}
      {nota && <span className="basis-full text-xs text-slate-500 sm:basis-auto">{nota}</span>}
      {children}
    </div>
  );
}

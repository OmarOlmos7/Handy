"use client";

// Tarjeta flotante que se arrastra por su barra a cualquier lugar de la pantalla (mouse o dedo).
// Empieza en el extremo derecho (arriba en la computadora, abajo en el teléfono); se puede minimizar a su barra. Posición y estado se recuerdan
// en este navegador. Anclada: empieza en su lugar de la página (p. ej. una columna) y flota al arrastrarla.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

interface Estado {
  x?: number;
  y?: number;
  minimizada?: boolean;
}

const MARGEN = 8;

function leerEstado(clave: string): Estado | null {
  try {
    const v = localStorage.getItem(clave);
    return v ? (JSON.parse(v) as Estado) : null;
  } catch {
    return null;
  }
}

function guardarEstado(clave: string, e: Estado) {
  try {
    localStorage.setItem(clave, JSON.stringify(e));
  } catch {
    // sin almacenamiento: no se recuerda
  }
}

export function TarjetaFlotante({
  clave,
  titulo,
  icono,
  textos,
  anclada = false,
  abiertaAlInicio = false,
  children,
}: {
  /** Nombre con el que se recuerda la posición. */
  clave: string;
  titulo: string;
  icono?: ReactNode;
  textos: { mover: string; minimizar: string; mostrar: string; acomodar?: string };
  /** Empieza dentro de la página (en su columna) y solo flota cuando el alumno la arrastra. */
  anclada?: boolean;
  /** Siempre empieza abierta al cargar la página (se puede minimizar durante la visita). */
  abiertaAlInicio?: boolean;
  children: ReactNode;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const arrastre = useRef<{ dx: number; dy: number } | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [minimizada, setMinimizada] = useState(false);

  // La posición se acota a la ventana para que la tarjeta nunca quede fuera de la vista.
  const acotar = useCallback((x: number, y: number) => {
    const el = caja.current;
    const w = el?.offsetWidth ?? 320;
    const h = el?.offsetHeight ?? 60;
    return {
      x: Math.min(Math.max(MARGEN, x), Math.max(MARGEN, window.innerWidth - w - MARGEN)),
      y: Math.min(Math.max(MARGEN, y), Math.max(MARGEN, window.innerHeight - Math.min(h, 56) - MARGEN)),
    };
  }, []);

  useEffect(() => {
    // Lo guardado se lee ya montada (en el servidor no hay ventana ni almacenamiento).
    const cuadro = requestAnimationFrame(() => {
      const e = leerEstado(clave);
      // En el teléfono empieza minimizada para no tapar ni empujar el contenido.
      setMinimizada(abiertaAlInicio ? false : (e?.minimizada ?? window.innerWidth < 640));
      if (e?.x !== undefined && e.y !== undefined) setPos(acotar(e.x, e.y));
    });
    const alCambiar = () => setPos((p) => (p ? acotar(p.x, p.y) : p));
    window.addEventListener("resize", alCambiar);
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener("resize", alCambiar);
    };
  }, [clave, acotar, abiertaAlInicio]);

  function empezar(ev: React.PointerEvent<HTMLDivElement>) {
    if ((ev.target as HTMLElement).closest("button")) return;
    const r = caja.current!.getBoundingClientRect();
    arrastre.current = { dx: ev.clientX - r.left, dy: ev.clientY - r.top };
    ev.currentTarget.setPointerCapture(ev.pointerId);
  }
  function mover(ev: React.PointerEvent<HTMLDivElement>) {
    if (!arrastre.current) return;
    setPos(acotar(ev.clientX - arrastre.current.dx, ev.clientY - arrastre.current.dy));
  }
  function soltar() {
    if (!arrastre.current) return;
    arrastre.current = null;
    setPos((p) => {
      if (p) guardarEstado(clave, { ...p, minimizada });
      return p;
    });
  }
  function alternar() {
    const nueva = !minimizada;
    setMinimizada(nueva);
    guardarEstado(clave, { ...(pos ?? {}), minimizada: nueva });
  }
  /** Anclada: deja de flotar y vuelve a su lugar en la página. */
  function regresar() {
    setPos(null);
    guardarEstado(clave, { minimizada });
  }
  // Con el teclado: flechas para moverla 24 px.
  function teclado(ev: React.KeyboardEvent<HTMLDivElement>) {
    const paso = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[ev.key];
    if (!paso) return;
    ev.preventDefault();
    const r = caja.current!.getBoundingClientRect();
    const p = acotar(r.left + paso[0], r.top + paso[1]);
    setPos(p);
    guardarEstado(clave, { ...p, minimizada });
  }

  return (
    <div
      ref={caja}
      role="complementary"
      aria-label={titulo}
      className={`flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 ${
        anclada && !pos
          ? "relative w-full shadow-sm"
          : `fixed z-40 shadow-[0_8px_30px_rgba(15,23,42,0.18)] ${minimizada ? "w-auto" : "w-[22rem] max-w-[calc(100vw-1rem)]"} ${pos ? "" : "right-4 bottom-4 sm:top-[88px] sm:bottom-auto"}`
      }`}
      style={pos ? { left: pos.x, top: pos.y } : undefined}
    >
      <div
        tabIndex={0}
        title={textos.mover}
        aria-label={`${titulo}. ${textos.mover}`}
        onPointerDown={empezar}
        onPointerMove={mover}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onKeyDown={teclado}
        className="flex cursor-grab touch-none items-center gap-2 bg-amber-400 px-3 py-1.5 text-sm font-semibold text-amber-950 select-none active:cursor-grabbing"
      >
        <span aria-hidden className="text-amber-800">⠿</span>
        {icono}
        <span className="min-w-0 flex-1 truncate">{titulo}</span>
        {anclada && pos && (
          <button
            type="button"
            onClick={regresar}
            title={textos.acomodar}
            aria-label={textos.acomodar}
            className="flex h-6 w-6 items-center justify-center rounded-md text-sm leading-none hover:bg-amber-300"
          >
            ⤓
          </button>
        )}
        <button
          type="button"
          onClick={alternar}
          aria-expanded={!minimizada}
          title={minimizada ? textos.mostrar : textos.minimizar}
          aria-label={minimizada ? textos.mostrar : textos.minimizar}
          className="flex h-6 w-6 items-center justify-center rounded-md text-base leading-none hover:bg-amber-300"
        >
          {minimizada ? "▢" : "–"}
        </button>
      </div>
      <div hidden={minimizada} className={anclada && !pos ? "p-3" : "max-h-[calc(100dvh-9rem)] overflow-y-auto p-3"}>
        {children}
      </div>
    </div>
  );
}

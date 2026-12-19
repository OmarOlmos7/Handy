"use client";

// Panelito que se abre junto a un botón pero se pinta sobre toda la página (portal al <body> con
// posición fija). Así no lo recorta una corredera horizontal (que tiene su propio desplazamiento),
// como las tarjetas de curso en "Mis cursos". Se recoloca al desplazar la página o la corredera.
import { useLayoutEffect, useRef, useState, type PointerEvent as EventoPuntero, type RefObject } from "react";
import { createPortal } from "react-dom";

const MARGEN = 8;

export function PanelFlotante({
  ancla,
  lado = "abajo",
  separacion = 4,
  className = "",
  children,
  onKeyDown,
}: {
  /** Elemento junto al que se abre (se alinea con su borde derecho). */
  ancla: RefObject<HTMLElement | null>;
  /** Lado preferido; si no cabe, se abre del otro. */
  lado?: "abajo" | "arriba";
  separacion?: number;
  className?: string;
  children: React.ReactNode;
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    const colocar = () => {
      const a = ancla.current?.getBoundingClientRect();
      const p = panel.current;
      if (!a || !p) return;
      const w = p.offsetWidth;
      const h = p.offsetHeight;
      const abajo = a.bottom + separacion;
      const arriba = a.top - separacion - h;
      const cabeAbajo = abajo + h <= window.innerHeight - MARGEN;
      const cabeArriba = arriba >= MARGEN;
      const top =
        lado === "abajo" ? (cabeAbajo || !cabeArriba ? abajo : arriba) : cabeArriba || !cabeAbajo ? arriba : abajo;
      const left = Math.min(Math.max(MARGEN, a.right - w), window.innerWidth - MARGEN - w);
      setPos((x) => (x && x.top === top && x.left === left ? x : { top: Math.max(MARGEN, top), left }));
    };
    colocar();
    window.addEventListener("scroll", colocar, true);
    window.addEventListener("resize", colocar);
    const obs = new ResizeObserver(colocar);
    if (panel.current) obs.observe(panel.current);
    return () => {
      window.removeEventListener("scroll", colocar, true);
      window.removeEventListener("resize", colocar);
      obs.disconnect();
    };
  }, [ancla, lado, separacion]);

  return createPortal(
    <div
      ref={panel}
      onKeyDown={onKeyDown}
      className={`fixed z-50 ${className}`}
      style={pos ? { top: pos.top, left: pos.left } : { top: -9999, left: -9999, visibility: "hidden" }}
    >
      {children}
    </div>,
    document.body,
  );
}

/**
 * Ajustes de una tarjeta de "Mis cursos" (pedido de Omar, 2026-12-15): el panel flota a la derecha
 * de la tarjeta, con su borde de arriba a la altura de la imagen (la postal); si no cabe, a la
 * izquierda. Se mueve a otra parte de la pantalla con clic sostenido (o el dedo) sobre su barra o
 * cualquier parte sin botones ni campos. Mientras no se mueve, sigue a la tarjeta al desplazar.
 */
export function PanelArrastrable({
  ancla,
  etiquetaMover,
  children,
  onKeyDown,
}: {
  /** Un elemento dentro de la tarjeta (el engrane): de ahí se buscan la tarjeta y su postal. */
  ancla: RefObject<HTMLElement | null>;
  /** Texto de la barra para moverlo (globo y lectores de pantalla). */
  etiquetaMover: string;
  children: React.ReactNode;
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const movido = useRef(false);
  const arrastre = useRef<{ dx: number; dy: number; id: number } | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [moviendo, setMoviendo] = useState(false);

  const acotar = (left: number, top: number) => {
    const p = panel.current;
    const w = p?.offsetWidth ?? 320;
    const h = p?.offsetHeight ?? 200;
    return {
      left: Math.min(Math.max(MARGEN, left), Math.max(MARGEN, window.innerWidth - MARGEN - w)),
      top: Math.min(Math.max(MARGEN, top), Math.max(MARGEN, window.innerHeight - MARGEN - Math.min(h, 80))),
    };
  };

  useLayoutEffect(() => {
    const colocar = () => {
      if (movido.current) return;
      const el = ancla.current;
      const p = panel.current;
      if (!el || !p) return;
      const tarjeta = (el.closest("[data-tarjeta-curso]") as HTMLElement | null) ?? el;
      const t = tarjeta.getBoundingClientRect();
      const postal = (tarjeta.querySelector("[data-postal]") as HTMLElement | null)?.getBoundingClientRect() ?? t;
      const w = p.offsetWidth;
      const h = p.offsetHeight;
      const sep = 12;
      const derecha = t.right + sep;
      const izquierda = t.left - sep - w;
      const left = derecha + w <= window.innerWidth - MARGEN ? derecha : izquierda >= MARGEN ? izquierda : window.innerWidth - MARGEN - w;
      // A la altura de la postal; si el panel es más alto que lo que queda de pantalla, su contenido
      // se desplaza por dentro (la barra para moverlo siempre queda a la vista).
      const top = Math.max(MARGEN, Math.min(postal.top, window.innerHeight - MARGEN - Math.min(h, 260)));
      setPos((x) => (x && x.top === top && x.left === left ? x : { top, left: Math.max(MARGEN, left) }));
    };
    colocar();
    window.addEventListener("scroll", colocar, true);
    window.addEventListener("resize", colocar);
    const obs = new ResizeObserver(colocar);
    if (panel.current) obs.observe(panel.current);
    return () => {
      window.removeEventListener("scroll", colocar, true);
      window.removeEventListener("resize", colocar);
      obs.disconnect();
    };
  }, [ancla]);

  function tomar(e: EventoPuntero<HTMLDivElement>) {
    if (e.button !== 0 || !pos) return;
    const objetivo = e.target as HTMLElement;
    if (objetivo.closest("button:not([data-mover]),a,input,select,textarea,label,[role=listbox],[role=option]")) return;
    arrastre.current = { dx: e.clientX - pos.left, dy: e.clientY - pos.top, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
    setMoviendo(true);
    e.preventDefault();
  }
  function mover(e: EventoPuntero<HTMLDivElement>) {
    const a = arrastre.current;
    if (!a || a.id !== e.pointerId) return;
    movido.current = true;
    setPos(acotar(e.clientX - a.dx, e.clientY - a.dy));
  }
  function soltar(e: EventoPuntero<HTMLDivElement>) {
    if (arrastre.current?.id !== e.pointerId) return;
    arrastre.current = null;
    setMoviendo(false);
  }

  return createPortal(
    <div
      ref={panel}
      data-panel-arrastrable=""
      onKeyDown={onKeyDown}
      onPointerDown={tomar}
      onPointerMove={mover}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      className={`fixed z-50 ${moviendo ? "cursor-grabbing select-none" : ""}`}
      style={pos ? { top: pos.top, left: pos.left } : { top: -9999, left: -9999, visibility: "hidden" }}
    >
      <div className={`rounded-xl shadow-xl ring-1 ring-slate-300 ${moviendo ? "ring-tinta-400" : ""}`}>
        <div
          data-mover=""
          title={etiquetaMover}
          aria-label={etiquetaMover}
          className={`flex h-5 touch-none items-center justify-center rounded-t-xl bg-slate-100 text-slate-400 ${moviendo ? "cursor-grabbing" : "cursor-grab"}`}
        >
          <svg width="28" height="8" viewBox="0 0 28 8" aria-hidden>
            {[2, 8, 14, 20, 26].flatMap((x) => [<circle key={`a${x}`} cx={x} cy={2} r={1.3} fill="currentColor" />, <circle key={`b${x}`} cx={x} cy={6} r={1.3} fill="currentColor" />])}
          </svg>
        </div>
        <div className="overflow-y-auto rounded-b-xl" style={{ maxHeight: pos ? `calc(100vh - ${pos.top + MARGEN + 20}px)` : undefined }}>
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}

"use client";

// Panelito que se abre junto a un botón pero se pinta sobre toda la página (portal al <body> con
// posición fija). Así no lo recorta una corredera horizontal (que tiene su propio desplazamiento),
// como las tarjetas de curso en "Mis cursos". Se recoloca al desplazar la página o la corredera.
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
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

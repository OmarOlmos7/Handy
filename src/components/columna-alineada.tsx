"use client";

// Columna derecha del panel del profesor: cada tarjeta (Actividades de hoy, Actividades próximas)
// toma la altura y la posición de una fila de tarjetas de curso, para que se vean alineadas.
// Solo en pantallas anchas, donde la columna va a un lado; en las angostas quedan una debajo de otra.
import { Children, useEffect, useRef, useState, type ReactNode } from "react";

const ANCHA = "(min-width: 1280px)";
const SEPARACION = 16;

type Lugar = { top: number; height?: number };

export function ColumnaAlineada({
  objetivo,
  filas = 1,
  desde,
  children,
}: {
  /** id del contenedor con las tarjetas de curso. */
  objetivo: string;
  /** Filas de tarjetas de curso que abarca cada hijo (la tarjeta verde del panel abarca 2). */
  filas?: number;
  /** id de un elemento (p. ej. el título "Mis cursos"): el primer hijo empieza a su altura en lugar de en la primera fila. */
  desde?: string;
  children: ReactNode;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const [lugares, setLugares] = useState<Lugar[] | null>(null);
  const hijos = Children.toArray(children);
  const cuantos = hijos.length;

  useEffect(() => {
    const destino = document.getElementById(objetivo);
    if (!destino || !caja.current) return;
    const medir = () => {
      const c = caja.current;
      if (!c || !window.matchMedia(ANCHA).matches) return setLugares(null);
      const base = c.getBoundingClientRect().top;
      // Filas de tarjetas de curso: se agrupan por su borde de arriba.
      const filasCurso: { top: number; bottom: number }[] = [];
      destino.querySelectorAll<HTMLElement>("[data-tarjeta-curso]").forEach((t) => {
        const r = t.getBoundingClientRect();
        const fila = filasCurso.find((f) => Math.abs(f.top - r.top) < 8);
        if (fila) fila.bottom = Math.max(fila.bottom, r.bottom);
        else filasCurso.push({ top: r.top, bottom: r.bottom });
      });
      if (!filasCurso.length) return setLugares(null);
      filasCurso.sort((a, b) => a.top - b.top);
      const nuevos: Lugar[] = [];
      for (let i = 0; i < cuantos; i++) {
        const f = filasCurso[i * filas];
        // Hasta la última fila que abarca (o la última que haya).
        const ultima = filasCurso[Math.min(i * filas + filas, filasCurso.length) - 1];
        // El primero puede empezar más arriba, a la altura del título de la sección.
        const arriba = i === 0 && desde ? (document.getElementById(desde)?.getBoundingClientRect().top ?? f?.top) : f?.top;
        if (f && ultima && arriba !== undefined) nuevos.push({ top: arriba - base, height: ultima.bottom - arriba });
        else {
          // Sin otra fila de cursos: va debajo de la anterior con su altura natural.
          const prev = nuevos[i - 1];
          nuevos.push({ top: prev ? prev.top + (prev.height ?? 0) + SEPARACION : 0 });
        }
      }
      setLugares((antes) => (JSON.stringify(antes) === JSON.stringify(nuevos) ? antes : nuevos));
    };
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(destino);
    window.addEventListener("resize", medir);
    return () => {
      obs.disconnect();
      window.removeEventListener("resize", medir);
    };
  }, [objetivo, cuantos, filas, desde]);

  if (!lugares) {
    return (
      <div ref={caja} className="space-y-4">
        {hijos}
      </div>
    );
  }
  const ultimo = lugares[lugares.length - 1];
  return (
    <div ref={caja} className="relative" style={{ height: ultimo.height !== undefined ? ultimo.top + ultimo.height : undefined }}>
      {hijos.map((h, i) => {
        const l = lugares[i];
        return (
          <div key={i} className="absolute inset-x-0" style={{ top: l.top, height: l.height }}>
            {h}
          </div>
        );
      })}
    </div>
  );
}

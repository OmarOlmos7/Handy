"use client";

import { useEffect } from "react";

/** Abre el cuadro de impresión en cuanto carga la página (para guardar la actividad como PDF). */
export function ImprimirAlAbrir() {
  useEffect(() => {
    const t = setTimeout(() => window.print(), 600);
    return () => clearTimeout(t);
  }, []);
  return null;
}

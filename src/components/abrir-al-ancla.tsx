"use client";

// Al llegar a un ancla (#etapa-curso-…), abre la sección plegable con ese id.
import { useEffect } from "react";

export function AbrirAlAncla({ prefijo }: { prefijo: string }) {
  useEffect(() => {
    const abrir = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id.startsWith(prefijo)) return;
      const el = document.getElementById(id);
      if (el instanceof HTMLDetailsElement) el.open = true;
    };
    abrir();
    window.addEventListener("hashchange", abrir);
    return () => window.removeEventListener("hashchange", abrir);
  }, [prefijo]);
  return null;
}

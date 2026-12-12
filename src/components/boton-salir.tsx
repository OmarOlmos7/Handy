"use client";

import { useState } from "react";
import { Globo } from "./iconos";

/**
 * Botón de salir al fondo de la franja izquierda: ícono de encendido verde e iluminado mientras la
 * sesión está activa; al apretarlo se pinta de rojo mientras se cierra la sesión.
 */
export function BotonSalir({ accion, texto }: { accion: () => void | Promise<void>; texto: string }) {
  const [saliendo, setSaliendo] = useState(false);
  return (
    <form action={accion} onSubmit={() => setSaliendo(true)}>
      <Globo texto={texto} lado="arriba-izq" activo={!saliendo}>
        <button
          type="submit"
          aria-label={texto}
          data-saliendo={saliendo || undefined}
          className={`flex h-10 w-10 items-center justify-center rounded-full ring-2 transition ${
            saliendo
              ? "bg-red-50 text-red-600 shadow-[0_0_12px_rgba(220,38,38,0.55)] ring-red-400"
              : "bg-emerald-50 text-emerald-600 shadow-[0_0_12px_rgba(16,185,129,0.55)] ring-emerald-400 hover:bg-emerald-100 active:bg-red-50 active:text-red-600 active:ring-red-400"
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden>
            <path d="M12 3v8" />
            <path d="M7.05 6.05a8 8 0 1 0 9.9 0" />
          </svg>
        </button>
      </Globo>
    </form>
  );
}

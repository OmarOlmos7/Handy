"use client";

// Zona para soltar una actividad arrastrada en la vista del curso (pedido de Omar, 2026-12-12): un
// subtema, el título de un tema o el encabezado de una unidad. La actividad cambia de lugar en el
// temario y conserva su fecha. El arrastre (con la actividad flotando) vive en arrastre-actividad.ts.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { moverActividadTemario } from "@/app/acciones";
import { registrarZona } from "./arrastre-actividad";
import { useTextos } from "./proveedor-textos";

export function ZonaSoltar({ unidad, tema = -1, subtema = -1, className = "", children }: { unidad: number; tema?: number; subtema?: number; className?: string; children: ReactNode }) {
  const router = useRouter();
  const { t } = useTextos();
  const ref = useRef<HTMLDivElement>(null);
  const [encima, setEncima] = useState(false);
  const [error, setError] = useState(false);
  const [pendiente, iniciar] = useTransition();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return registrarZona({
      el,
      marcar: setEncima,
      soltar: (id) =>
        new Promise<void>((resolver, rechazar) => {
          iniciar(async () => {
            try {
              await moverActividadTemario(id, unidad, tema, subtema);
              setError(false);
              router.refresh();
              resolver();
            } catch (e) {
              setError(true);
              rechazar(e);
            }
          });
        }),
    });
  }, [unidad, tema, subtema, router]);

  return (
    <div
      ref={ref}
      data-zona-soltar=""
      className={`relative ${className} transition ${encima ? "bg-tinta-50 outline-2 -outline-offset-2 outline-tinta-400 outline-dashed" : ""} ${pendiente ? "opacity-80" : ""}`}
    >
      {children}
      {/* Flota sobre la zona para no mover nada de lugar mientras se arrastra. */}
      {encima && (
        <span className="pointer-events-none absolute top-1 right-3 z-20 rounded-full bg-tinta-600 px-2 py-0.5 text-xs font-medium text-white shadow">
          {t.profesor.filaActividad.soltarAqui}
        </span>
      )}
      {error && (
        <span role="alert" className="ml-2 text-xs text-error">
          {t.profesor.filaActividad.noSeMovio}
        </span>
      )}
    </div>
  );
}

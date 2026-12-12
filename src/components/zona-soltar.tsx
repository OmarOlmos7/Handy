"use client";

// Zona para soltar una actividad arrastrada en la vista del curso (pedido de Omar, 2026-12-12): un
// subtema, el título de un tema o el encabezado de una unidad. La actividad cambia de lugar en el
// temario y conserva su fecha.
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { moverActividadTemario } from "@/app/acciones";
import { TIPO_ARRASTRE } from "./fila-actividad";
import { useTextos } from "./proveedor-textos";

export function ZonaSoltar({ unidad, tema = -1, subtema = -1, className = "", children }: { unidad: number; tema?: number; subtema?: number; className?: string; children: ReactNode }) {
  const router = useRouter();
  const { t } = useTextos();
  const [encima, setEncima] = useState(false);
  const [error, setError] = useState(false);
  const [pendiente, iniciar] = useTransition();
  const sirve = (e: React.DragEvent) => e.dataTransfer.types.includes(TIPO_ARRASTRE);
  return (
    <div
      onDragOver={(e) => {
        if (!sirve(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setEncima(true);
      }}
      onDragLeave={() => setEncima(false)}
      onDrop={(e) => {
        if (!sirve(e)) return;
        e.preventDefault();
        setEncima(false);
        const id = e.dataTransfer.getData(TIPO_ARRASTRE);
        if (!id) return;
        iniciar(async () => {
          try {
            await moverActividadTemario(id, unidad, tema, subtema);
            setError(false);
            router.refresh();
          } catch {
            setError(true);
          }
        });
      }}
      className={`${className} transition ${encima ? "bg-tinta-50 outline-2 -outline-offset-2 outline-tinta-400 outline-dashed" : ""} ${pendiente ? "opacity-60" : ""}`}
    >
      {children}
      {encima && <span className="ml-2 text-xs font-medium text-tinta-700">{t.profesor.filaActividad.soltarAqui}</span>}
      {error && (
        <span role="alert" className="ml-2 text-xs text-error">
          {t.profesor.filaActividad.noSeMovio}
        </span>
      )}
    </div>
  );
}

"use client";

// Botón "Confirmar rúbrica" dentro de la propuesta de evaluación: confirma lo que ya está guardado,
// sin bajar hasta el editor. Verde y destellando porque es el paso que sigue.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { confirmarRubrica } from "@/app/acciones";
import { useTextos } from "./proveedor-textos";
import { Boton } from "./ui";

export function BotonConfirmarRubrica({ actividadId }: { actividadId: string }) {
  const router = useRouter();
  const tr = useTextos().t.profesor.rubricaEditor;
  const [error, setError] = useState("");
  const [pendiente, iniciar] = useTransition();
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Boton
        variante="paso"
        disabled={pendiente}
        onClick={() =>
          iniciar(async () => {
            setError("");
            try {
              await confirmarRubrica(actividadId);
              router.refresh();
            } catch {
              setError(tr.noSeGuardo);
            }
          })
        }
      >
        {pendiente ? tr.guardando : tr.confirmar}
      </Boton>
      {error && <span className="text-sm text-error">{error}</span>}
    </span>
  );
}

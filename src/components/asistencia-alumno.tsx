"use client";

// Botón con que el alumno registra su asistencia después de escanear el QR del salón.
import { useState, useTransition } from "react";
import { registrarAsistenciaQr, type ResultadoQrAlumno } from "@/app/acciones-asistencia";
import type { EstadoAsistencia } from "@/lib/tipos";
import { formato } from "@/lib/i18n/idiomas";
import { PuntoEstado } from "./asistencia";
import { useTextos } from "./proveedor-textos";
import { Boton } from "./ui";

export function RegistrarAsistenciaQr({
  grupoId,
  sesion,
  firma,
  nombre,
  marcaPrevia,
}: {
  grupoId: string;
  sesion: string;
  firma: { f?: string; r?: string; e?: string; s?: string };
  nombre: string;
  /** Marca que ya tiene si se registró antes con este QR. */
  marcaPrevia?: EstadoAsistencia;
}) {
  const { t } = useTextos();
  const tq = t.asistencia.alumnoQr;
  const [resultado, setResultado] = useState<ResultadoQrAlumno | undefined>(marcaPrevia ? { ok: true, estado: marcaPrevia, ya: true } : undefined);
  const [pendiente, iniciar] = useTransition();

  if (resultado && "ok" in resultado) {
    const e = resultado.estado;
    return (
      <div className={`rounded-xl px-4 py-5 text-center ${e === "retardo" ? "bg-aviso-suave" : e === "falta" ? "bg-error-suave" : "bg-acierto-suave"}`}>
        <p className="flex items-center justify-center gap-2 text-lg font-semibold text-slate-900">
          <PuntoEstado estado={e} grande /> {t.asistencia.estados[e]}
        </p>
        <p className="mt-1 text-sm text-slate-700">{resultado.ya ? tq.yaRegistrada : e === "retardo" ? tq.listoRetardo : tq.listo}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-700">{formato(tq.hola, { nombre })}</p>
      <Boton
        type="button"
        className="w-full !py-3 text-base"
        disabled={pendiente}
        onClick={() =>
          iniciar(async () => {
            try {
              setResultado(await registrarAsistenciaQr(grupoId, sesion, firma));
            } catch {
              setResultado({ error: "noSeGuardo" });
            }
          })
        }
      >
        {pendiente ? tq.registrando : `✅ ${tq.registrar}`}
      </Boton>
      {resultado && "error" in resultado && <p className="rounded-lg bg-error-suave p-3 text-sm text-error">{tq.errores[resultado.error]}</p>}
    </div>
  );
}

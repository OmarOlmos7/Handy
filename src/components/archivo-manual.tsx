"use client";

// Archivo (PowerPoint, Word, Excel, PDF, audio…) dentro del contenido de una actividad de
// "Creación manual": se abre con el previsualizador (Office con su formato original) al tocarlo.
import { useState } from "react";
import { ICONO_CLASE } from "@/lib/contenido";
import type { ClaseArchivo } from "@/lib/tipos";
import { useTextos } from "./proveedor-textos";
import { VistaArchivo } from "./visor-archivos";

export function ArchivoManual({ ruta, nombre, clase, nota }: { ruta: string; nombre: string; clase: ClaseArchivo; nota?: string }) {
  const tm = useTextos().t.manual;
  const [abierto, setAbierto] = useState(clase === "audio");
  return (
    <div className="overflow-hidden rounded-xl bg-white ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center gap-3 px-3 py-2">
        <span className="text-2xl" aria-hidden>
          {ICONO_CLASE[clase]}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-slate-900">{nombre}</span>
          {nota && <span className="block text-xs text-slate-500">{nota}</span>}
        </span>
        <button type="button" onClick={() => setAbierto(!abierto)} className="rounded-lg bg-tinta-50 px-3 py-1.5 text-sm font-medium text-tinta-700 ring-1 ring-tinta-200 hover:bg-tinta-100" aria-expanded={abierto}>
          {abierto ? tm.ocultarArchivo : tm.verArchivo}
        </button>
        <a href={`/api/archivos/${ruta}`} download={nombre} className="text-sm font-medium text-slate-600 underline hover:text-tinta-700">
          {tm.descargar}
        </a>
      </div>
      {abierto && (
        <div className="border-t border-slate-200">
          <VistaArchivo archivo={{ ruta, nombre, clase }} />
        </div>
      )}
    </div>
  );
}

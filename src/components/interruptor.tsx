"use client";

// Interruptor de encendido/apagado (switch) con su etiqueta y una ayuda corta debajo.
export function Interruptor({
  etiqueta,
  ayuda,
  activo,
  onCambio,
  deshabilitado = false,
  textoSi,
  textoNo,
}: {
  etiqueta: string;
  ayuda?: string;
  activo: boolean;
  onCambio: (v: boolean) => void;
  /** No se puede cambiar (p. ej. es la última opción encendida). */
  deshabilitado?: boolean;
  textoSi: string;
  textoNo: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={activo}
        aria-label={etiqueta}
        disabled={deshabilitado}
        onClick={() => onCambio(!activo)}
        className={`relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${activo ? "bg-tinta-600" : "bg-slate-300"} ${deshabilitado ? "cursor-not-allowed opacity-70" : "cursor-pointer"}`}
      >
        <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${activo ? "translate-x-6" : "translate-x-1"}`} />
      </button>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-slate-800">
          {etiqueta} <span className={`ml-1 text-xs font-medium ${activo ? "text-tinta-700" : "text-slate-500"}`}>· {activo ? textoSi : textoNo}</span>
        </span>
        {ayuda && <span className="block text-xs text-slate-500">{ayuda}</span>}
      </span>
    </div>
  );
}

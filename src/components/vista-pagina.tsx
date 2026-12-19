"use client";

// Encabezado de cada página corregida con el botón para verla en pantalla completa: la misma
// hoja con sus marcas y comentarios, ajustada a la pantalla o al ancho.
import { useRef, useState, type ReactNode } from "react";
import { formato } from "@/lib/i18n/idiomas";
import { useTextos } from "./proveedor-textos";

function IconoExpandir() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  );
}

export function VistaPagina({ pagina, total, children }: { pagina: number; total: number; children: ReactNode }) {
  const th = useTextos().t.profesor.hojaAlumno;
  const dialogo = useRef<HTMLDialogElement>(null);
  const [abierta, setAbierta] = useState(false);
  const [alAncho, setAlAncho] = useState(false);
  const titulo = formato(th.paginaDe, { p: pagina, n: total });
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{titulo}</span>
        <button
          type="button"
          onClick={() => {
            setAbierta(true);
            dialogo.current?.showModal();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-tinta-700 ring-1 ring-tinta-200 hover:bg-tinta-50"
        >
          <IconoExpandir /> {th.pantallaCompleta}
        </button>
      </div>
      {children}
      <dialog
        ref={dialogo}
        aria-label={titulo}
        onClose={() => setAbierta(false)}
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-slate-900 p-0 text-white backdrop:bg-transparent"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-3 px-4 py-2.5">
            <span className="text-sm font-semibold">{titulo}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAlAncho((v) => !v)}
                className="rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-white/40 hover:bg-white/10"
              >
                {alAncho ? th.ajustarPagina : th.ajustarAncho}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => dialogo.current?.close()}
                className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 hover:bg-slate-100"
              >
                ✕ {th.cerrar}
              </button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-auto px-4 pb-4">
            {/* Página entera: el ancho que deja ver toda la hoja (foto 3:4 al 72 %) en el alto disponible. */}
            <div className="mx-auto text-slate-900" style={{ width: alAncho ? "100%" : "min(100%, calc((100dvh - 4.5rem) / 0.97))" }}>
              {abierta && children}
            </div>
          </div>
        </div>
      </dialog>
    </div>
  );
}

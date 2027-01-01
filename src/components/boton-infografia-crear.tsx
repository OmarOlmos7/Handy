"use client";
// Botón que abre la infografía del Modelo CREAR (imagen de Omar, versión pastel) en una ventana.
import { useRef } from "react";

export function BotonInfografiaCrear({ texto, cerrar, alt }: { texto: string; cerrar: string; alt: string }) {
  const ventana = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => ventana.current?.showModal()}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
      >
        <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.6}>
          <circle cx="10" cy="10" r="7.5" />
          <path d="M10 2.5v7.5l5.3 5.3M10 10 4.7 15.3M10 10H2.5" />
        </svg>
        {texto}
      </button>
      <dialog
        ref={ventana}
        aria-label={alt}
        onClick={(e) => {
          // Clic fuera de la imagen (en el fondo) cierra la ventana.
          if (e.target === ventana.current) ventana.current?.close();
        }}
        className="m-auto w-[min(92vw,40rem)] rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-900/60"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <p className="text-sm font-semibold text-slate-900">{alt}</p>
          <button type="button" onClick={() => ventana.current?.close()} className="rounded-lg px-2.5 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100">
            {cerrar}
          </button>
        </div>
        <div className="p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/crear/infografia-crear-pastel.webp" alt={alt} width={907} height={947} className="mx-auto h-auto w-full max-w-lg" />
        </div>
      </dialog>
    </>
  );
}

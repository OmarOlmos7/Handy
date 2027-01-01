"use client";

/** Botón de borrar una consulta, con confirmación. */
export function BotonBorrarConsulta({ accion, confirmar, texto }: { accion: () => Promise<void>; confirmar: string; texto: string }) {
  return (
    <form
      action={accion}
      className="ml-auto"
      onSubmit={(e) => {
        if (!window.confirm(confirmar)) e.preventDefault();
      }}
    >
      <button type="submit" className="rounded-lg px-2 py-1.5 text-sm text-error hover:bg-error-suave" title={texto}>
        🗑 <span className="sr-only">{texto}</span>
      </button>
    </form>
  );
}

"use client";

// Actividad en equipo: el alumno que entrega escribe las matrículas o correos de sus compañeros.
import { useTextos } from "./proveedor-textos";
import { campo } from "./ui";

export function CampoIntegrantes({ valor, onCambio, className = "" }: { valor: string; onCambio: (v: string) => void; className?: string }) {
  const te = useTextos().t.altaReactivos.equipo;
  return (
    <label className={`block rounded-xl bg-tinta-50 p-4 text-sm font-semibold text-slate-900 ring-1 ring-tinta-200 ${className}`}>
      👥 {te.titulo}
      <textarea
        name="integrantes"
        rows={2}
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        className={`${campo} font-normal`}
        placeholder={te.ejemplo}
        autoComplete="off"
      />
      <span className="mt-1 block text-xs font-normal text-slate-600">{te.ayuda}</span>
    </label>
  );
}

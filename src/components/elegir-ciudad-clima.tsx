"use client";

// Selector de la ciudad del clima: "Automática" (por IP, con zonas metropolitanas juntas) o una
// ciudad fija que este navegador recuerda. Lo usan el encabezado y Configuración.
import { useState, useTransition } from "react";
import { elegirCiudadClima } from "@/app/acciones-clima";
import { CIUDADES_CLIMA } from "@/lib/ciudades-clima";
import { useTextos } from "./proveedor-textos";

/** Avisa al encabezado que pida el clima de nuevo. */
export const EVENTO_CIUDAD_CLIMA = "ciudad-clima-cambio";

export function ElegirCiudadClima({ inicial, alCambiar, className = "" }: { inicial: string; alCambiar?: () => void; className?: string }) {
  const { t } = useTextos();
  const tc = t.barra.clima;
  const [valor, setValor] = useState(inicial);
  const [pendiente, iniciar] = useTransition();
  return (
    <label className={`block text-sm ${className}`}>
      <span className="font-medium text-slate-700">{tc.ciudad}</span>
      <select
        value={valor}
        disabled={pendiente}
        onChange={(e) => {
          const id = e.target.value;
          setValor(id);
          iniciar(async () => {
            await elegirCiudadClima(id);
            window.dispatchEvent(new Event(EVENTO_CIUDAD_CLIMA));
            alCambiar?.();
          });
        }}
        className="mt-1 block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-800 ring-1 ring-slate-300 focus:ring-2 focus:ring-tinta-500 disabled:opacity-60"
      >
        <option value="">{tc.automatica}</option>
        {CIUDADES_CLIMA.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nombre}
          </option>
        ))}
      </select>
      <span className="mt-1 block text-xs text-slate-500">{tc.ayuda}</span>
    </label>
  );
}

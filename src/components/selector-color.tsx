"use client";

import { useEffect, useRef, useState } from "react";
import { COLORES, colorDe } from "@/lib/colores";
import { Globo, type LadoGlobo } from "./iconos";
import { useTextos } from "./proveedor-textos";

/** Círculo de color que abre la paleta para elegir otro (o quitarlo). */
export function SelectorColor({
  valor,
  etiqueta,
  onElegir,
  disabled,
  globo,
  abajo = false,
}: {
  valor?: string;
  etiqueta: string;
  onElegir: (clave: string) => void;
  disabled?: boolean;
  /** Etiqueta en globo (tooltip) en lugar del `title` del navegador. */
  globo?: LadoGlobo;
  /** Abre la paleta hacia abajo (p. ej. dentro del engrane de la tarjeta). */
  abajo?: boolean;
}) {
  const { t } = useTextos();
  const c = t.profesor.comun;
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const actual = colorDe(valor);

  useEffect(() => {
    if (!abierto) return;
    const cerrar = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener("mousedown", cerrar);
    document.addEventListener("keydown", cerrar);
    return () => {
      document.removeEventListener("mousedown", cerrar);
      document.removeEventListener("keydown", cerrar);
    };
  }, [abierto]);

  return (
    <div ref={caja} className={`relative ${abierto ? "z-40" : "z-20"}`}>
      <Globo texto={etiqueta} lado={globo ?? "arriba"} activo={Boolean(globo) && !abierto}>
      <button
        type="button"
        title={globo ? undefined : etiqueta}
        aria-label={etiqueta}
        aria-expanded={abierto}
        disabled={disabled}
        onClick={() => setAbierto((a) => !a)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg transition hover:bg-slate-100 disabled:opacity-40"
      >
        <span
          className={`block h-[18px] w-[18px] rounded-full ${actual ? actual.punto : "border-2 border-dashed border-slate-400"}`}
        />
      </button>
      </Globo>
      {abierto && (
        <div
          role="listbox"
          aria-label={c.colores}
          className={`absolute ${abajo ? "top-11 left-0" : "bottom-11 right-0"} w-48 rounded-xl bg-white p-3 shadow-lg ring-1 ring-slate-200`}
        >
          <div className="grid grid-cols-4 gap-2">
            {COLORES.map((col) => (
              <button
                key={col.clave}
                type="button"
                role="option"
                aria-selected={col.clave === valor}
                title={c.nombresColores[col.clave as keyof typeof c.nombresColores] ?? col.nombre}
                aria-label={c.nombresColores[col.clave as keyof typeof c.nombresColores] ?? col.nombre}
                onClick={() => {
                  setAbierto(false);
                  onElegir(col.clave);
                }}
                className={`h-8 w-8 rounded-full ${col.punto} ${col.clave === valor ? "ring-2 ring-slate-900 ring-offset-2" : "hover:scale-110"} transition`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setAbierto(false);
              onElegir("");
            }}
            className="mt-2 w-full rounded-md py-1 text-xs text-slate-500 hover:bg-slate-100"
          >
            {c.sinColor}
          </button>
        </div>
      )}
    </div>
  );
}

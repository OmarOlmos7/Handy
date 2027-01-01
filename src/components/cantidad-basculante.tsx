"use client";

// Basculante para elegir una cantidad (etapas 1-5, equipos 2-6…) con "+" al final para escribir
// otra. Con "+" aparece un campo numérico entre el primer número fuera de la barra y el máximo.
import { useState } from "react";
import { Basculante } from "./basculante";

export function CantidadBasculante({
  etiqueta,
  opciones,
  valor,
  onCambio,
  maximo,
  textoOtro,
  preguntaOtro,
  textoMaximo,
  ayuda,
  className = "",
}: {
  etiqueta: string;
  /** Números de la barra, de menor a mayor (p. ej. 1 a 5). */
  opciones: number[];
  /** Cantidad actual; 0 o fuera de la barra por debajo, ninguna opción elegida. */
  valor: number;
  onCambio: (n: number) => void;
  maximo: number;
  /** Ayuda del botón "+". */
  textoOtro: string;
  /** Etiqueta del campo numérico ("¿Cuántas etapas?"). */
  preguntaOtro: string;
  /** "máx. {n}" ya con el número. */
  textoMaximo: string;
  ayuda?: string;
  className?: string;
}) {
  const ultimo = opciones.at(-1) ?? 1;
  const [otro, setOtro] = useState(valor > ultimo);
  const enOtro = otro || valor > ultimo;
  const elegido = enOtro ? "otro" : opciones.includes(valor) ? String(valor) : "";
  return (
    <div className={`w-fit max-w-full min-w-0 ${className}`}>
      <Basculante
        etiqueta={etiqueta}
        valor={elegido}
        onCambio={(v) => {
          if (v === "otro") {
            setOtro(true);
            onCambio(Math.min(maximo, Math.max(ultimo + 1, valor)));
          } else {
            setOtro(false);
            onCambio(Number(v));
          }
        }}
        opciones={[...opciones.map((n) => ({ valor: String(n), texto: String(n) })), { valor: "otro", texto: "+", ayuda: textoOtro }]}
        ayuda={ayuda}
      />
      {enOtro && (
        <label className="mt-2 flex items-center gap-2 text-xs font-medium text-slate-600">
          {preguntaOtro}
          <input
            type="number"
            min={ultimo + 1}
            max={maximo}
            value={valor}
            onChange={(e) => onCambio(Math.max(ultimo + 1, Math.min(maximo, Math.round(Number(e.target.value)) || ultimo + 1)))}
            className="w-16 rounded-md border border-slate-300 px-2 py-1 text-sm"
          />
          <span className="text-slate-400">{textoMaximo}</span>
        </label>
      )}
    </div>
  );
}

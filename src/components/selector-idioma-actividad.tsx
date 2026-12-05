"use client";

// "Idioma de la actividad" como menú desplegable con la bandera del país y el nombre del idioma
// en su variante regional (Español (México), Español (Argentina), English (United Kingdom)…).
// Manda dos campos: "idioma" (es, en…) y "variante" (país de 2 letras).
import { useState } from "react";
import { IDIOMAS, type Idioma } from "@/lib/i18n/idiomas";
import { VARIANTES, bandera, nombreVariante, partesVariante, valorVariante, varianteInicial } from "@/lib/i18n/variantes";

export function SelectorIdiomaActividad({
  etiqueta,
  ayuda,
  idiomaInicial,
  paisInicial,
  className = "",
}: {
  etiqueta: string;
  ayuda?: string;
  idiomaInicial: Idioma;
  /** País del profesor (de su agenda o de su IP), para elegir la variante. */
  paisInicial?: string;
  className?: string;
}) {
  const [valor, setValor] = useState(valorVariante(idiomaInicial, varianteInicial(idiomaInicial, paisInicial)));
  const { idioma, pais } = partesVariante(valor);
  // La bandera va al inicio de cada opción ("🇲🇽 Español (México)").
  return (
    <label className={`block min-w-0 text-sm font-medium text-slate-700 ${className}`}>
      {etiqueta}
      <input type="hidden" name="idioma" value={idioma} />
      <input type="hidden" name="variante" value={pais} />
      <span className="relative mt-1 block">
        <select
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          title={ayuda}
          className="block w-full appearance-none rounded-full border border-slate-300 bg-white py-2 pr-9 pl-4 text-sm font-semibold text-slate-800 shadow-sm focus:border-tinta-500 focus:ring-2 focus:ring-tinta-200 focus:outline-none"
        >
          {IDIOMAS.map((i) =>
            VARIANTES[i].map((p) => (
              <option key={`${i}-${p}`} value={valorVariante(i, p)}>
                {bandera(p)} {nombreVariante(i, p)}
              </option>
            )),
          )}
        </select>
        <svg viewBox="0 0 20 20" aria-hidden className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-500" fill="currentColor">
          <path d="M5.5 7.5 10 12l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </label>
  );
}

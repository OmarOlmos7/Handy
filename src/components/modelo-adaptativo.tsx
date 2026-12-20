"use client";

// Paso de evaluación: estado de la selección adaptativa del modelo (muestra, análisis y modelo
// elegido). Solo informa; el modelo no se elige aquí (se enciende o apaga en Configuración).
import Link from "next/link";
import { useState } from "react";
import { COLORES_ESCALA, INFO_MOTOR, indiceEscala } from "@/lib/configuracion";
import { formato } from "@/lib/i18n/idiomas";
import { candidatosDe, referenciaDe, type SeleccionModelo } from "@/lib/modelo-adaptativo";
import type { EsfuerzoIA, PrecisionIA } from "@/lib/tipos";
import { useTextos } from "./proveedor-textos";

function nombre(p: PrecisionIA, esfuerzos: Record<EsfuerzoIA, string>) {
  return `${INFO_MOTOR[p.motor].nombreCorto} - ${esfuerzos[p.esfuerzo]}`;
}

export function EstadoModeloAdaptativo({
  seleccion,
  adaptativo,
  fija,
}: {
  /** Selección guardada en la actividad o, si aún no llega ninguna entrega, la que se armará. */
  seleccion?: SeleccionModelo;
  adaptativo: boolean;
  /** Modelo de Configuración para el formato de la actividad (con la selección apagada). */
  fija: PrecisionIA;
}) {
  const { t, locale } = useTextos();
  const ta = t.modelosIA.adaptativo;
  const [abierto, setAbierto] = useState(false);
  const actual = !adaptativo ? fija : seleccion?.elegido;
  const candidatos = seleccion ? candidatosDe(seleccion.uso, seleccion.clase) : [];
  const ref = candidatos.length ? referenciaDe(candidatos) : undefined;
  const evaluadas = seleccion?.muestra.length ?? 0;

  let resumen: string;
  if (!adaptativo) resumen = formato(ta.fija, { m: nombre(fija, t.esfuerzos) });
  else if (seleccion?.elegido) resumen = formato(ta.elegido, { m: nombre(seleccion.elegido, t.esfuerzos) });
  else if (evaluadas > 0) resumen = formato(ta.muestra, { n: evaluadas, t: seleccion?.tamano ?? 1 });
  else resumen = formato(ta.muestraVacia, { t: seleccion?.tamano ?? 1 });

  const f = (x: number) => x.toLocaleString(locale, { maximumFractionDigits: 1 });
  const analisis = seleccion?.analisis;
  return (
    <section className="mb-4 rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      <button
        type="button"
        onClick={() => setAbierto(!abierto)}
        aria-expanded={abierto}
        className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3 text-left"
      >
        <span>
          <span className="block font-semibold text-slate-900">{ta.panel}</span>
          <span className="mt-0.5 flex items-center gap-2 text-sm text-slate-600">
            {actual && <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLORES_ESCALA[indiceEscala(actual)] }} />}
            {resumen}
          </span>
        </span>
        {adaptativo && (
          <span className="flex items-center gap-1.5 text-sm font-medium text-tinta-700">
            <span aria-hidden className={`transition ${abierto ? "rotate-90" : ""}`}>▸</span>
            {abierto ? t.modelosIA.ocultar : ta.titulo}
          </span>
        )}
      </button>
      {abierto && adaptativo && seleccion && (
        <div className="space-y-3 border-t border-slate-100 px-5 py-4 text-sm text-slate-700">
          <p className="text-slate-600">
            {ta.formato[seleccion.uso]} · {ta.tipo[seleccion.clase]}
          </p>
          {seleccion.verificacion && !seleccion.elegido && <p>{ta.verificacion}</p>}
          {seleccion.elegido && (
            <p>
              {seleccion.cambioDesde
                ? formato(ta.cambio, { a: nombre(seleccion.cambioDesde, t.esfuerzos), m: nombre(seleccion.elegido, t.esfuerzos) })
                : seleccion.elegido.motor === ref?.motor
                  ? ta.razonOpus
                  : ta.razonBarato}
              {(seleccion.subidas ?? 0) > 0 && <> {formato(ta.subidas, { n: seleccion.subidas! })}</>}
            </p>
          )}
          {analisis && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <caption className="mb-1 text-left font-medium text-slate-800">{ta.tabla}</caption>
                <thead className="text-xs text-slate-500">
                  <tr>
                    <th className="py-1 pr-3 font-medium">{ta.colModelo}</th>
                    <th className="py-1 pr-3 font-medium">{ta.colDif}</th>
                    <th className="py-1 pr-3 font-medium">{ta.colMax}</th>
                    <th className="py-1 pr-3 font-medium">{ta.colCoin}</th>
                    <th className="py-1 font-medium">{ta.colOk}</th>
                  </tr>
                </thead>
                <tbody>
                  {analisis.map((a) => {
                    const p = candidatos.find((c) => c.motor === a.motor);
                    const esRef = a.motor === ref?.motor;
                    return (
                      <tr key={a.motor} className="border-t border-slate-100">
                        <td className="py-1.5 pr-3 font-medium text-slate-900">{p ? nombre(p, t.esfuerzos) : INFO_MOTOR[a.motor].nombreCorto}</td>
                        {esRef ? (
                          <td colSpan={4} className="py-1.5 text-slate-500">{ta.referencia}</td>
                        ) : (
                          <>
                            <td className="py-1.5 pr-3">{formato(ta.puntos, { n: f(a.diferenciaPromedio) })}</td>
                            <td className="py-1.5 pr-3">{formato(ta.puntos, { n: f(a.diferenciaMaxima) })}</td>
                            <td className="py-1.5 pr-3">
                              {Math.round(a.coincidencia * 100)}%{a.fallos > 0 && <span className="text-error"> · {formato(ta.fallos, { n: a.fallos })}</span>}
                            </td>
                            <td className={`py-1.5 font-medium ${a.cumple ? "text-acierto" : "text-error"}`}>{a.cumple ? ta.siTxt : ta.noTxt}</td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-xs text-slate-500">{ta.ayuda}</p>
          <Link href="/profesor/configuracion#precision" className="inline-block text-sm font-medium text-tinta-700 underline-offset-2 hover:underline">
            {ta.cambiar}
          </Link>
        </div>
      )}
    </section>
  );
}

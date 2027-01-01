// Etapas de un proyecto como cuadros, con la misma imagen que las unidades de la línea de tiempo
// del curso: franja de color con el número y el ícono de su tipo (oscura si ya cerró su entrega,
// clara si sigue en fila) y debajo nombre, fechas, entregas y avance; unidas por flechas. La etapa
// que se desarrolla hoy va marcada en rojo con una luz que parpadea. Lo usan la pestaña
// "Actividades proyecto" del curso y la ruta de avance del proyecto (profesor y alumno).
import Link from "next/link";
import type { ReactNode } from "react";
import type { Diccionario } from "@/lib/i18n/diccionario";
import { formato } from "@/lib/i18n/idiomas";
import type { EtapaEnTiempo } from "@/lib/linea-proyecto";
import { colorProgreso, colorUnidad } from "@/lib/mapa-temario";
import { CLASE_ANCHO_CUADRO, CLASE_COLUMNAS, clasesFlecha, estiloColumnas } from "./linea-tiempo-curso";
import { fechaLarga } from "./ui";

export interface CuadroEtapa {
  id: string;
  nombre: string;
  icono: ReactNode;
  /** Estado en el calendario; sin él (faltan fechas) se pinta como en fila, o cerrada si está completa. */
  tiempo?: EtapaEnTiempo;
  /** Avance de la etapa (0 a 100). */
  avance: number;
  /** Renglón corto bajo las fechas (p. ej. "3 de 5 entregas") y si ya está completo. */
  detalle?: string;
  detalleListo?: boolean;
  /** Vínculo de la etapa (a sus actividades o a su evaluación). */
  href?: string;
  /** Etapa abierta en la página (se resalta con un contorno azul). */
  elegida?: boolean;
}

/** Colores de la etapa según su estado, como las unidades de la línea de tiempo del curso. */
export function coloresEtapa(estado: EtapaEnTiempo["estado"] | undefined, i: number) {
  const c = colorUnidad(i);
  const e = estado ?? "pendiente";
  const fondo = e === "pendiente" ? c.fondo : e === "en_curso" ? c.borde : c.nodo;
  return { fondo, texto: e === "pendiente" ? c.nodo : "#ffffff" };
}

export function CuadrosEtapas({ etapas, t, locale, textoAvance }: { etapas: CuadroEtapa[]; t: Diccionario; locale: string; textoAvance: string }) {
  const tp = t.marco.proyectoCurso;
  const n = etapas.length;
  const corta = (iso: string) => fechaLarga(iso, locale);
  const estadoTexto = (e: EtapaEnTiempo | undefined) =>
    !e ? tp.pendiente : e.estado === "cerrada" ? tp.cerrada : e.estado === "cubierta" ? tp.cubierta : e.estado === "en_curso" ? tp.enCurso : tp.pendiente;
  return (
    <div className="@container">
      <ol className={`flex flex-wrap justify-center gap-x-7 gap-y-4 overflow-x-clip p-1 ${CLASE_COLUMNAS}`} style={estiloColumnas(n)}>
        {etapas.map((etapa, i) => {
          const e = etapa.tiempo;
          const completa = e?.estado === "cerrada" || etapa.avance >= 100;
          const { fondo, texto } = coloresEtapa(e?.estado ?? (completa ? "cerrada" : undefined), i);
          const enCurso = e?.estado === "en_curso";
          const estado = estadoTexto(e);
          const cuerpo = (
            <div
              className={`relative flex aspect-square flex-col overflow-hidden rounded-xl bg-white shadow-sm ${enCurso ? "unidad-en-curso ring-2 ring-red-600" : "ring-1 ring-slate-200"}`}
              title={`${formato(tp.etapa, { n: i + 1 })} · ${estado}`}
            >
              <div className="flex h-9 shrink-0 items-center gap-1.5 px-2.5" style={{ background: fondo, color: texto }}>
                <span className="text-xl leading-none font-semibold" aria-hidden>
                  {i + 1}
                </span>
                {enCurso ? (
                  // Hoy se desarrolla: luz roja que parpadea en lugar del ícono.
                  <span className="inline-flex min-w-0 items-center gap-1 rounded-full bg-white px-1.5 py-0.5 text-[9px] font-bold whitespace-nowrap text-red-700">
                    <span className="luz-en-curso h-1.5 w-1.5 rounded-full bg-red-600" aria-hidden />
                    {estado}
                  </span>
                ) : (
                  <span className="ml-auto [&_svg]:h-5 [&_svg]:w-5">{etapa.icono}</span>
                )}
              </div>
              <div className="flex min-h-0 flex-1 flex-col gap-0.5 px-2.5 py-1.5">
                {!enCurso && <span className="sr-only">{estado}</span>}
                <p className="line-clamp-2 text-xs leading-tight font-semibold text-slate-900" title={etapa.nombre}>
                  <span className="sr-only">{formato(tp.etapa, { n: i + 1 })}: </span>
                  {etapa.nombre}
                </p>
                {e && (
                  <p className="text-[10px] leading-tight text-slate-500">
                    {corta(e.desde)} – {corta(e.hasta)}
                  </p>
                )}
                {etapa.detalle && <p className={`text-[10px] leading-tight font-medium ${etapa.detalleListo ? "text-acierto" : "text-tinta-700"}`}>{etapa.detalle}</p>}
                <div className="mt-auto" title={formato(textoAvance, { p: etapa.avance })}>
                  <div className="h-1 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full" style={{ width: `${etapa.avance}%`, background: colorProgreso(etapa.avance) }} />
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-500">{etapa.avance} %</p>
                </div>
              </div>
              {completa && <Paloma className="absolute right-1 bottom-1 h-6 w-6" />}
            </div>
          );
          const clase = `block h-full rounded-xl transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta-500 ${
            etapa.elegida ? "outline-3 outline-offset-2 outline-tinta-500" : ""
          }`;
          return (
            <li key={etapa.id} className={`relative ${CLASE_ANCHO_CUADRO}`}>
              {!etapa.href ? (
                cuerpo
              ) : etapa.href.startsWith("#") ? (
                <a href={etapa.href} className={clase}>
                  {cuerpo}
                </a>
              ) : (
                <Link href={etapa.href} aria-current={etapa.elegida ? "true" : undefined} className={clase}>
                  {cuerpo}
                </Link>
              )}
              {i < n - 1 && (
                <svg viewBox="0 0 24 12" className={`absolute top-1/2 -right-[1.6rem] hidden h-3 w-6 -translate-y-1/2 text-slate-400 ${clasesFlecha(i, n)}`} aria-hidden>
                  <path d="M1 6h20M16 1.5 21 6l-5 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Paloma azul en un círculo, para lo que está completo al 100 %. */
export function Paloma({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="11" fill="#2563eb" stroke="#fff" strokeWidth="2" />
      <path d="M7 12.4l3.2 3.2L17 8.8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

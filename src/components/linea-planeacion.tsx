"use client";

// Línea de tiempo de la planeación didáctica (pedido de Omar, 2026-12-12): a lo ancho de la
// pantalla, las unidades con su número y nombre completo y, sobre la línea, un círculo por subtema
// (1.1, 1.2…) en la fecha propuesta. Los círculos se arrastran (o se mueven con las flechas) para
// cambiar la fecha; la tabla se actualiza al momento y la fecha se guarda al soltar.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { formato } from "@/lib/i18n/idiomas";
import { limitarFechaPunto, type CalendarioUnidad, type PuntoPlaneacion } from "@/lib/planeacion";
import { IconoIA } from "./nueva-planeacion";
import { useTextos } from "./proveedor-textos";

const DIA = 86_400_000;
const aDia = (f: string) => Math.round(Date.parse(`${f}T00:00:00Z`) / DIA);
const aFecha = (d: number) => new Date(d * DIA).toISOString().slice(0, 10);
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "3 sep" (sin año). */
export function fechaCorta(iso: string, locale?: string) {
  const [a, m, d] = iso.split("-").map(Number);
  if (locale && !locale.startsWith("es")) return new Date(Date.UTC(a, m - 1, d)).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  return `${d} ${MESES[m - 1]}`;
}

function mesCorto(iso: string, locale?: string) {
  const [a, m] = iso.split("-").map(Number);
  if (locale && !locale.startsWith("es")) return new Date(Date.UTC(a, m - 1, 1)).toLocaleDateString(locale, { month: "short", timeZone: "UTC" });
  return MESES[m - 1];
}

/** "Unidad 1. Números…" ya trae su número: no se repite. */
export function nombreUnidad(nombre: string, indice: number, plantilla: string) {
  return /^(unidad|unit|unité|unidade|einheit|bloque|módulo|modulo|parcial|\d)/i.test(nombre) ? nombre : `${formato(plantilla, { n: indice + 1 })} · ${nombre}`;
}

// Un color por unidad (se repite si hay más).
const COLORES = [
  { franja: "bg-sky-50 ring-sky-200", circulo: "bg-sky-600 hover:bg-sky-700", texto: "text-sky-900" },
  { franja: "bg-emerald-50 ring-emerald-200", circulo: "bg-emerald-600 hover:bg-emerald-700", texto: "text-emerald-900" },
  { franja: "bg-violet-50 ring-violet-200", circulo: "bg-violet-600 hover:bg-violet-700", texto: "text-violet-900" },
  { franja: "bg-orange-50 ring-orange-200", circulo: "bg-orange-600 hover:bg-orange-700", texto: "text-orange-900" },
  { franja: "bg-rose-50 ring-rose-200", circulo: "bg-rose-600 hover:bg-rose-700", texto: "text-rose-900" },
  { franja: "bg-teal-50 ring-teal-200", circulo: "bg-teal-600 hover:bg-teal-700", texto: "text-teal-900" },
];

export function LineaTiempoPlaneacion({
  unidades,
  calendario,
  aviso,
  onMover,
  onSoltar,
  onRestablecer,
}: {
  /** Nombre completo de cada unidad, con su número. */
  unidades: string[];
  calendario: CalendarioUnidad[];
  aviso: "" | "guardando" | "ok" | "error";
  onMover: (unidad: number, clave: string, fecha: string) => void;
  onSoltar: (unidad: number, clave: string, fecha: string) => void;
  onRestablecer?: () => void;
}) {
  const { t, locale } = useTextos();
  const tl = t.planeacion.linea;
  const pista = useRef<HTMLDivElement>(null);
  const [activo, setActivo] = useState<string | null>(null);
  const [arrastre, setArrastre] = useState<{ iu: number; clave: string; fecha: string } | null>(null);
  // Fecha que tenía el círculo al presionarlo (para no guardar si no se movió).
  const inicioArrastre = useRef<string>("");

  const conFechas = calendario.filter((c) => c.unidad);
  const encabezado = (
    <div className="flex items-center justify-center gap-2 bg-[#2c4a74] px-4 py-3 text-center text-sm font-bold tracking-wide text-white uppercase">
      <IconoIA /> {tl.titulo}
    </div>
  );
  if (conFechas.length === 0) {
    return (
      <div className="mb-6 overflow-hidden rounded-xl ring-1 ring-slate-300">
        {encabezado}
        <p className="bg-[#e6eef8] px-4 py-3 text-sm text-slate-700">{tl.sinFechas}</p>
      </div>
    );
  }

  const A = aDia(conFechas[0].unidad!.desde);
  const B = aDia(conFechas[conFechas.length - 1].unidad!.hasta);
  const total = Math.max(1, B - A + 1);
  const x = (fecha: string) => ((aDia(fecha) - A + 0.5) / total) * 100;
  const puntosTodos = calendario.flatMap((c, iu) => c.puntos.map((p) => ({ ...p, iu })));
  // Para que no se encimen los letreros de fecha: arriba y abajo, alternados.
  const ancho = Math.max(900, puntosTodos.length * 46);

  // Primero de cada mes dentro del curso, para las marcas.
  const meses: string[] = [];
  for (let d = A; d <= B; d++) {
    const f = aFecha(d);
    if (f.endsWith("-01") || d === A) meses.push(f);
  }

  function fechaEn(clientX: number) {
    const r = pista.current?.getBoundingClientRect();
    if (!r || r.width === 0) return null;
    const dia = A + Math.floor(((clientX - r.left) / r.width) * total);
    return aFecha(Math.min(B, Math.max(A, dia)));
  }

  function mover(iu: number, p: PuntoPlaneacion, fecha: string | null) {
    if (!fecha) return null;
    const limitada = limitarFechaPunto(calendario[iu], p.clave, fecha);
    if (limitada && limitada !== p.desde) onMover(iu, p.clave, limitada);
    return limitada;
  }

  function alPresionar(e: PointerEvent<HTMLButtonElement>, iu: number, p: PuntoPlaneacion) {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setActivo(p.clave + iu);
    setArrastre({ iu, clave: p.clave, fecha: p.desde });
  }
  function alMover(e: PointerEvent<HTMLButtonElement>, iu: number, p: PuntoPlaneacion) {
    if (!arrastre || arrastre.iu !== iu || arrastre.clave !== p.clave) return;
    const f = mover(iu, p, fechaEn(e.clientX));
    if (f) setArrastre({ ...arrastre, fecha: f });
  }
  function alSoltar(iu: number, p: PuntoPlaneacion, original: string) {
    if (!arrastre || arrastre.iu !== iu || arrastre.clave !== p.clave) return;
    setArrastre(null);
    if (arrastre.fecha !== original) onSoltar(iu, p.clave, arrastre.fecha);
  }
  function alTecla(e: KeyboardEvent<HTMLButtonElement>, iu: number, p: PuntoPlaneacion) {
    const pasos: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -7, ArrowUp: 7, PageDown: -7, PageUp: 7 };
    const paso = pasos[e.key];
    if (!paso) return;
    e.preventDefault();
    const f = mover(iu, p, aFecha(aDia(p.desde) + (e.shiftKey ? paso * 7 : paso)));
    if (f && f !== p.desde) onSoltar(iu, p.clave, f);
  }

  return (
    <div className="mb-6 overflow-hidden rounded-xl ring-1 ring-slate-300">
      {encabezado}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 bg-[#e6eef8] px-4 py-2 text-xs text-slate-700">
        <span>{tl.ayuda}</span>
        <span className="ml-auto flex items-center gap-3">
          {aviso && (
            <span className={aviso === "error" ? "text-rose-700" : aviso === "ok" ? "text-emerald-700" : "animate-pulse text-slate-500"} role="status">
              {aviso === "guardando" ? tl.guardando : aviso === "ok" ? tl.guardado : tl.noSeGuardo}
            </span>
          )}
          {onRestablecer && (
            <button type="button" onClick={onRestablecer} className="rounded-lg bg-white px-2.5 py-1 font-medium text-tinta-700 ring-1 ring-slate-300 hover:bg-slate-50">
              {tl.restablecer}
            </button>
          )}
        </span>
      </div>
      <div className="overflow-x-auto bg-white px-8 pt-3 pb-8">
        <div className="relative" style={{ minWidth: ancho }}>
          {/* Unidades a lo ancho, con número y nombre completo. */}
          <div className="relative h-14">
            {calendario.map((c, iu) => {
              if (!c.unidad) return null;
              const col = COLORES[iu % COLORES.length];
              const izq = ((aDia(c.unidad.desde) - A) / total) * 100;
              const an = ((aDia(c.unidad.hasta) - aDia(c.unidad.desde) + 1) / total) * 100;
              return (
                <div key={iu} className={`absolute inset-y-0 overflow-hidden rounded-lg px-2 py-1 ring-1 ${col.franja}`} style={{ left: `${izq}%`, width: `calc(${an}% - 4px)` }}>
                  <p className={`text-xs leading-tight font-semibold ${col.texto}`}>{unidades[iu]}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {fechaCorta(c.unidad.desde, locale)} – {fechaCorta(c.unidad.hasta, locale)}
                  </p>
                </div>
              );
            })}
          </div>
          {/* Línea con los subtemas. */}
          <div ref={pista} className="relative mt-1 h-24 touch-none select-none">
            <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-slate-300" />
            {calendario.map((c, iu) =>
              c.unidad && iu > 0 ? <div key={`s${iu}`} className="absolute top-1/2 h-6 w-px -translate-y-1/2 bg-slate-500" style={{ left: `${((aDia(c.unidad.desde) - A) / total) * 100}%` }} /> : null,
            )}
            {puntosTodos.map((p, k) => {
              const col = COLORES[p.iu % COLORES.length];
              const id = p.clave + p.iu;
              const enArrastre = arrastre?.iu === p.iu && arrastre.clave === p.clave;
              const abierto = activo === id || enArrastre;
              const arriba = k % 2 === 0;
              return (
                <div key={id} className="absolute top-1/2" style={{ left: `${x(p.desde)}%`, zIndex: abierto ? 20 : 10 }}>
                  <button
                    type="button"
                    aria-label={formato(tl.punto, { n: p.numero, nombre: p.nombre, fecha: fechaCorta(p.desde, locale) })}
                    onPointerDown={(e) => {
                      inicioArrastre.current = p.desde;
                      alPresionar(e, p.iu, p);
                    }}
                    onPointerMove={(e) => alMover(e, p.iu, p)}
                    onPointerUp={() => alSoltar(p.iu, p, inicioArrastre.current)}
                    onPointerCancel={() => alSoltar(p.iu, p, inicioArrastre.current)}
                    onPointerEnter={() => setActivo(id)}
                    onPointerLeave={() => !enArrastre && setActivo((a) => (a === id ? null : a))}
                    onFocus={() => setActivo(id)}
                    onBlur={() => setActivo((a) => (a === id ? null : a))}
                    onKeyDown={(e) => alTecla(e, p.iu, p)}
                    className={`flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full text-[11px] font-bold text-white shadow ring-2 transition-shadow focus:outline-none focus-visible:ring-4 active:cursor-grabbing ${col.circulo} ${
                      p.movido ? "ring-amber-400" : "ring-white"
                    } ${enArrastre ? "scale-110 shadow-lg" : ""}`}
                  >
                    {p.numero}
                  </button>
                  <span className={`pointer-events-none absolute left-0 -translate-x-1/2 text-[10px] whitespace-nowrap ${p.movido ? "font-semibold text-amber-800" : "text-slate-500"} ${arriba ? "-top-9" : "top-5"}`}>
                    {fechaCorta(p.desde, locale)}
                  </span>
                  {abierto && (
                    // Globo debajo de la fecha de abajo, para ver cómo se mueve el círculo al cambiar la fecha (pedido de Omar, 2026-12-14).
                    <div role="tooltip" className={`pointer-events-none absolute top-9 w-44 rounded-md bg-slate-900 px-2 py-1 text-[10px] leading-snug text-white shadow-lg ${
                        x(p.desde) < 10 ? "-left-5" : x(p.desde) > 90 ? "-right-5" : "left-0 -translate-x-1/2"
                      }`}>
                      <p className="font-semibold">
                        {p.numero} · {p.nombre}
                      </p>
                      <p className="text-slate-300">{formato(t.planeacion.tabla.del, { desde: fechaCorta(p.desde, locale), hasta: fechaCorta(p.hasta, locale) })}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {/* Meses. */}
          <div className="relative h-4">
            {meses.map((f) => (
              <span key={f} className="absolute text-[10px] text-slate-400 uppercase" style={{ left: `${((aDia(f) - A) / total) * 100}%` }}>
                {mesCorto(f, locale)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

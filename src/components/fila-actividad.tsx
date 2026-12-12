"use client";

import { leerFechas } from "@/lib/periodo";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { borrarActividad, cambiarFechaActividad, colorActividad, editarDatosActividad } from "@/app/acciones";
import { colorDe } from "@/lib/colores";
import { aCampoFechaHora, fechaHoraLarga } from "@/lib/resultados";
import { BotonIcono, IconoBasura, IconoLapiz } from "./iconos";
import { SelectorColor } from "./selector-color";
import { Boton, BotonLink, fechaLarga } from "./ui";
import { formato } from "@/lib/i18n/idiomas";
import { useTextos } from "./proveedor-textos";
import { CopiarActividad } from "./copiar-elemento";
import { vigilarArrastre } from "./arrastre-actividad";

const campoChico = "w-full rounded-md border border-slate-300 px-2 py-1 text-sm outline-none focus:border-tinta-500 focus:ring-2 focus:ring-tinta-100";

/** Renglón de una actividad en la vista del curso, con lápiz para editar, duplicar y bote para borrar. */
export function FilaActividad({
  id,
  titulo,
  fecha,
  resultadosDesde,
  envioDesde,
  envioHasta,
  paginas,
  entregas,
  promedio,
  colorPromedio,
  recibidas,
  color,
  etiqueta,
  copiar,
  icono,
  cerrada,
  colorTipo,
  arrastrable,
}: {
  /** Ícono del tipo de actividad, al inicio del renglón. */
  icono?: string;
  /** Datos para el ícono de duplicar (en este curso o en otro). */
  copiar?: { grupoId: string; cursoActual: string; tituloCopia: string; cursos: { id: string; nombre: string }[] };
  id: string;
  titulo: string;
  fecha: string;
  /** Desde cuándo ven los alumnos sus resultados (ISO). */
  resultadosDesde?: string;
  /** Recepción de entregas de la actividad (ISO), para revisar la liberación de resultados. */
  envioDesde?: string;
  envioHasta?: string;
  paginas: number;
  /** Entregas recibidas y alumnos del curso. */
  entregas: { n: number; total: number };
  /** Ya pasó la fecha de entrega: "Cerrado" (no acepta envíos). */
  cerrada: boolean;
  /** Color de su tipo (Configuración), si la actividad no tiene uno propio. */
  colorTipo?: string;
  /** Se puede arrastrar a otro subtema, tema o unidad. */
  arrastrable?: boolean;
  promedio?: string;
  colorPromedio?: string;
  recibidas: number;
  color?: string;
  etiqueta?: string;
}) {
  const router = useRouter();
  const { t, locale } = useTextos();
  const c = t.profesor.comun;
  const tf = t.profesor.filaActividad;
  const [editando, setEditando] = useState(false);
  const [cambiandoFecha, setCambiandoFecha] = useState(false);
  const [error, setError] = useState("");
  const [pendiente, iniciar] = useTransition();

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    setError("");
    try {
      leerFechas({ envioDesde: aCampoFechaHora(envioDesde), envioHasta: aCampoFechaHora(envioHasta), resultadosDesde: String(datos.get("resultadosDesde") ?? "") });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return;
    }
    iniciar(async () => {
      try {
        await editarDatosActividad(id, String(datos.get("titulo")), String(datos.get("fecha")), String(datos.get("resultadosDesde") ?? ""));
        setEditando(false);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : c.noSeGuardo);
      }
    });
  }

  function cambiar(accion: () => Promise<void>) {
    iniciar(async () => {
      try {
        await accion();
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : c.noSeGuardo);
      }
    });
  }

  function borrar() {
    const aviso = recibidas
      ? formato(tf.confirmarConEntregas, { titulo, n: recibidas })
      : formato(tf.confirmar, { titulo });
    if (!window.confirm(aviso)) return;
    iniciar(async () => {
      try {
        await borrarActividad(id);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : c.noSeBorro);
      }
    });
  }

  if (editando) {
    return (
      <li className="px-5 py-4">
        <form onSubmit={guardar} className="grid gap-3 sm:grid-cols-[1fr_10rem_13rem_auto] sm:items-end">
          <label className="block text-xs font-medium text-slate-500">
            {tf.titulo}
            <input name="titulo" defaultValue={titulo} required autoFocus className={campoChico} />
          </label>
          <label className="block text-xs font-medium text-slate-500">
            {tf.fechaAplicacion}
            <input name="fecha" type="date" defaultValue={fecha} required className={campoChico} />
          </label>
          <label className="block text-xs font-medium text-slate-500">
            {tf.resultadosDesde}
            <input name="resultadosDesde" type="datetime-local" defaultValue={aCampoFechaHora(resultadosDesde)} className={campoChico} />
          </label>
          <div className="flex gap-2">
            <Boton type="submit" disabled={pendiente} className="!px-3 !py-1.5">
              {c.guardar}
            </Boton>
            <Boton type="button" variante="secundario" onClick={() => setEditando(false)} className="!px-3 !py-1.5">
              {c.cancelar}
            </Boton>
          </div>
        </form>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          {tf.ayudaAntes}
          <Link href={`/profesor/actividades/${id}/hoja`} className="font-medium text-tinta-700 hover:underline">
            {tf.hojaImprimible}
          </Link>
          {tf.ayudaMedio}
          <Link href={`/profesor/actividades/${id}/solucion`} className="font-medium text-tinta-700 hover:underline">
            {tf.laSolucion}
          </Link>
          .
        </p>
        <BotonLink
          href={`/profesor/actividades/${id}/editar`}
          variante="secundario"
          title={tf.reeditarAyuda}
          className="inline-flex shrink-0 items-center gap-2 !px-3 !py-1.5"
        >
          <IconoLapiz />
          {tf.reeditar}
        </BotonLink>
        </div>
        {error && <p className="mt-2 text-xs text-error">{error}</p>}
      </li>
    );
  }

  const franja = colorDe(color) ?? colorDe(colorTipo);
  return (
    <li
      data-actividad={id}
      onPointerDown={arrastrable && !pendiente ? (e) => vigilarArrastre(e.nativeEvent, e.currentTarget, id) : undefined}
      // El arrastre lo hacemos con la actividad flotando; se evita el arrastre nativo del enlace.
      onDragStart={arrastrable ? (e) => e.preventDefault() : undefined}
      title={arrastrable ? tf.arrastrar : undefined}
      className={`relative grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 py-3 pr-5 pl-6 first:rounded-t-xl last:rounded-b-xl hover:bg-slate-50 lg:grid-cols-[2rem_minmax(0,1fr)_6rem_8.5rem_7rem_auto] ${arrastrable ? "cursor-grab active:cursor-grabbing" : ""} ${pendiente ? "opacity-60" : ""}`}
    >
      {franja && <span className={`absolute inset-y-0 left-0 w-1.5 [li:first-child>&]:rounded-tl-xl [li:last-child>&]:rounded-bl-xl ${franja.franja}`} aria-hidden />}
      {/* Ícono del tipo; el nombre del tipo va en su globo de ayuda. */}
      <span className="relative z-10 cursor-help text-center text-xl" title={etiqueta || undefined} aria-label={etiqueta || undefined}>
        {icono ?? "🏷️"}
      </span>
      <div className="min-w-0">
        <Link href={`/profesor/actividades/${id}`} className="font-medium after:absolute after:inset-0">
          {titulo}
        </Link>
        <p className="text-sm text-slate-500">
          {/* Fecha de entrega como botón: al cambiarla, la actividad se acomoda en su lugar por fecha. */}
          {cambiandoFecha ? (
            <input
              type="date"
              autoFocus
              defaultValue={fecha}
              aria-label={tf.fechaEntrega}
              disabled={pendiente}
              onBlur={() => setCambiandoFecha(false)}
              onKeyDown={(e) => e.key === "Escape" && setCambiandoFecha(false)}
              onChange={(e) => {
                const f = e.target.value;
                if (!f || f === fecha) return;
                setCambiandoFecha(false);
                cambiar(() => cambiarFechaActividad(id, f));
              }}
              className="relative z-10 rounded-md border border-slate-300 px-2 py-0.5 text-sm"
            />
          ) : (
            <button
              type="button"
              onClick={() => setCambiandoFecha(true)}
              disabled={pendiente}
              title={tf.cambiarFecha}
              className="relative z-10 -mx-1 rounded-md px-1 font-medium text-tinta-700 hover:bg-tinta-50 hover:underline"
            >
              {formato(tf.fechaEntregaValor, { f: fechaLarga(fecha, locale) })}
            </button>
          )}{" "}
          · {formato(paginas === 1 ? c.pagina1 : c.paginaN, { n: paginas })}
          {resultadosDesde && formato(tf.resultadosDesdeCorto, { f: fechaHoraLarga(resultadosDesde, locale) })}
        </p>
        {error && <p className="relative z-10 text-xs text-error">{error}</p>}
      </div>
      {/* Columnas alineadas en todos los renglones: estatus, entregas, promedio y herramientas. */}
      <div className="col-span-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm lg:contents">
        <span>
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${cerrada ? "bg-red-50 text-red-700 ring-1 ring-red-200" : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"}`}>
            <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${cerrada ? "bg-red-500" : "bg-emerald-500"}`} />
            {cerrada ? tf.cerrado : tf.activo}
          </span>
        </span>
        <span className="text-slate-600 tabular-nums">{formato(tf.entregasN, entregas)}</span>
        <span className={`font-semibold ${colorPromedio}`}>{promedio ? formato(tf.promedio, { p: promedio }) : ""}</span>
        <span className="flex items-center gap-1 lg:justify-end">
          <BotonIcono etiqueta={tf.editar} onClick={() => setEditando(true)} disabled={pendiente}>
            <IconoLapiz />
          </BotonIcono>
          {copiar && <CopiarActividad icono actividadId={id} {...copiar} />}
          <SelectorColor valor={color} etiqueta={tf.cambiarColor} onElegir={(c) => cambiar(() => colorActividad(id, c))} disabled={pendiente} />
          <BotonIcono etiqueta={tf.borrar} peligro onClick={borrar} disabled={pendiente}>
            <IconoBasura />
          </BotonIcono>
        </span>
      </div>
    </li>
  );
}

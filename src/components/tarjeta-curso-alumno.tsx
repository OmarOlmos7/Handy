"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { archivarCursoAlumno, colorCursoAlumno, salirDelCursoAlumno } from "@/app/acciones-alumno";
import { formato } from "@/lib/i18n/idiomas";
import { BotonIcono, Globo, IconoArchivar, IconoBasura, IconoCalendario, IconoDesarchivar, IconoEngrane } from "./iconos";
import { SobreAvisos } from "./avisos";
import { IconoAsesoriasCurso } from "./asesorias";
import { FranjaImagen } from "./franja-imagen";
import { SelectorColor } from "./selector-color";
import { PanelArrastrable } from "./panel-flotante";
import { useTextos } from "./proveedor-textos";

/**
 * Tarjeta de un curso en el portal del alumno, con el mismo formato que la del profesor: título y
 * fechas; al centro la imagen del curso teñida con el degradado de su color (abre el curso); hasta
 * abajo, repartidos a lo ancho, mensajes, calendario, asesorías, calificaciones y el engrane, que
 * guarda el color de su tarjeta, archivarla (o restaurarla) y salir del curso. Todos con globo.
 */
export function TarjetaCursoAlumno({
  id,
  materia,
  nombre,
  color,
  imagen,
  porEntregar,
  archivado = false,
  avisosSinLeer = 0,
  periodo,
  asesorias,
}: {
  id: string;
  materia: string;
  nombre: string;
  color?: string;
  /** Versión de la imagen que puso el profesor (sin valor, solo el degradado). */
  imagen?: string;
  porEntregar: number;
  /** La tarjeta está en "Cursos archivados": muestra el botón para restaurarla. */
  archivado?: boolean;
  /** Avisos del curso que el alumno aún no abre (número en el sobre). */
  avisosSinLeer?: number;
  /** Fechas del curso ya formateadas. */
  periodo?: string;
  /** Resumen de sus asesorías en el curso: realizadas, minutos y próximas. */
  asesorias?: { realizadas: number; minutos: number; proximas: number };
}) {
  const router = useRouter();
  const { t } = useTextos();
  const tc = t.alumno.cursos;
  const ta = t.archivados;
  const [error, setError] = useState("");
  const [pendiente, iniciar] = useTransition();
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLSpanElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  // El menú del engrane se cierra con Escape o al hacer clic fuera.
  useEffect(() => {
    if (!abierto) return;
    const cerrar = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !caja.current?.contains(e.target as Node) && !menu.current?.contains(e.target as Node) && !(e.target as Element).closest?.("[data-panel-arrastrable]")) setAbierto(false);
    };
    document.addEventListener("mousedown", cerrar);
    document.addEventListener("keydown", cerrar);
    return () => {
      document.removeEventListener("mousedown", cerrar);
      document.removeEventListener("keydown", cerrar);
    };
  }, [abierto]);

  function pintar(clave: string) {
    iniciar(async () => {
      try {
        await colorCursoAlumno(id, clave);
        router.refresh();
      } catch {
        setError(tc.noColor);
      }
    });
  }

  function archivar() {
    iniciar(async () => {
      try {
        await archivarCursoAlumno(id, !archivado);
        router.refresh();
      } catch {
        setError(archivado ? ta.noSeRestauro : ta.noSeArchivo);
      }
    });
  }

  function quitar() {
    if (!window.confirm(formato(ta.confirmarQuitar, { curso: `${materia} · ${nombre}` }))) return;
    iniciar(async () => {
      try {
        await salirDelCursoAlumno(id);
        router.refresh();
      } catch {
        setError(ta.noSeQuito);
      }
    });
  }

  const href = `/alumno/cursos/${id}`;
  const srcImagen = imagen ? `/api/cursos/${encodeURIComponent(id)}/imagen?v=${encodeURIComponent(imagen)}` : undefined;
  const ajustes = t.asesorias.ajustes.titulo;

  return (
    <div
      data-tarjeta-curso=""
      className={`relative flex min-w-0 flex-col overflow-visible rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-tinta-300 ${
        abierto ? "z-40" : ""
      } ${pendiente ? "opacity-60" : ""}`}
    >
      {/* El enlace cubre toda la tarjeta; los íconos quedan encima. */}
      <Link href={href} className="block min-w-0 px-4 pt-4 pb-3 after:absolute after:inset-0 after:rounded-2xl" title={`${materia} · ${nombre}`}>
        <span className="line-clamp-2 text-xs font-semibold uppercase tracking-wider text-tinta-600">{materia}</span>
        <span className="mt-0.5 block truncate text-lg font-semibold text-slate-900">{nombre}</span>
        <span className={`block truncate text-xs ${periodo ? "text-slate-500" : "text-slate-400 italic"}`}>{periodo ?? t.profesor.tarjetaCurso.sinFechas}</span>
        {porEntregar > 0 && (
          <span className="mt-0.5 block text-xs font-medium text-aviso">
            {porEntregar} {tc.porEntregar.toLocaleLowerCase()}
          </span>
        )}
      </Link>
      {/* La imagen también abre el curso. */}
      <Link href={href} tabIndex={-1} aria-hidden data-postal="" className="relative flex min-h-40 flex-1 flex-col">
        <FranjaImagen color={color} src={srcImagen} className="flex-1" />
      </Link>
      {error && <p className="relative z-10 px-4 pt-2 text-xs text-error">{error}</p>}
      {/* Hasta abajo, repartidos a lo ancho: mensajes, calendario, asesorías, calificaciones y el engrane. */}
      <div className="flex items-center justify-between px-3 py-2">
        <SobreAvisos href={`${href}/avisos`} sinLeer={avisosSinLeer} globo="abajo-izq" />
        <Globo texto={t.asesorias.calendario.titulo} lado="abajo">
          <Link href={`/alumno/calendario?curso=${encodeURIComponent(id)}`} aria-label={t.asesorias.calendario.titulo} className={claseIcono}>
            <IconoCalendario />
          </Link>
        </Globo>
        <IconoAsesoriasCurso href={`${href}/asesorias`} solicitadas={asesorias?.proximas ?? 0} etiqueta={t.asesorias.agendaAlumnoBoton} globo="abajo" />
        <Globo texto={tc.cuaderno} lado="abajo">
          <Link href={`${href}/cuaderno`} aria-label={tc.cuaderno} className={claseIcono}>
            <IconoCalificaciones />
          </Link>
        </Globo>
        <span ref={caja} className="relative z-30 inline-flex">
          <BotonIcono etiqueta={ajustes} globo={abierto ? undefined : "abajo-der"} aria-expanded={abierto} onClick={() => setAbierto((x) => !x)}>
            <IconoEngrane />
          </BotonIcono>
          {abierto && (
            // Flota a la derecha de la tarjeta, a la altura de la postal, y se arrastra a otro lugar.
            <PanelArrastrable ancla={caja} etiquetaMover={t.autoestudio.companero.mover}>
            <div ref={menu} className="rounded-b-xl bg-white p-3">
              <p className="mb-1 text-sm font-semibold whitespace-nowrap text-slate-900">{ajustes}</p>
              <div className="flex items-center gap-1">
                <SelectorColor valor={color} etiqueta={tc.cambiarColor} onElegir={pintar} disabled={pendiente} globo="abajo-izq" abajo />
                <BotonIcono etiqueta={archivado ? ta.restaurar : ta.archivar} globo="abajo" onClick={archivar} disabled={pendiente}>
                  {archivado ? <IconoDesarchivar /> : <IconoArchivar />}
                </BotonIcono>
                <BotonIcono etiqueta={ta.quitar} globo="abajo-der" peligro onClick={quitar} disabled={pendiente}>
                  <IconoBasura />
                </BotonIcono>
              </div>
            </div>
            </PanelArrastrable>
          )}
        </span>
      </div>
    </div>
  );
}

const claseIcono = "relative z-10 inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-tinta-50 hover:text-tinta-700";

/** Calificaciones: barras como en el menú Herramientas del alumno. */
function IconoCalificaciones() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />
    </svg>
  );
}

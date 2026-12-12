"use client";

import type { ClaseHorario } from "@/lib/tipos";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { archivarGrupo, borrarGrupo, colorGrupo, renombrarGrupo } from "@/app/acciones";
import { duplicarGrupo } from "@/app/acciones-copiar";
import { degradadoCurso } from "@/lib/colores";
import { BotonIcono, Globo, IconoAlumnos, IconoArchivar, IconoBasura, IconoDuplicar, IconoImagen, IconoLapiz } from "./iconos";
import { SobreAvisos } from "./avisos";
import { AjustesCurso, BotonCalendario, IconoAsesoriasCurso } from "./asesorias";
import { SelectorColor } from "./selector-color";
import { SelectorAsignaturaCurso, type AsignaturaOpcion } from "./asignatura-curso";
import { Boton } from "./ui";
import { formato } from "@/lib/i18n/idiomas";
import { useTextos } from "./proveedor-textos";

/** Peso máximo de la imagen de la tarjeta (el servidor vuelve a revisarlo). */
const MAX_BYTES_IMAGEN = 8 * 1024 * 1024;

const campoChico = "w-full rounded-md border border-slate-300 px-2 py-1 text-sm outline-none focus:border-tinta-500 focus:ring-2 focus:ring-tinta-100";

/**
 * Tarjeta de un curso en el panel: título y fechas del curso; al centro, sin texto, la imagen del
 * curso teñida con el degradado de su color; abajo los íconos de mensajes, calendario, asesorías y
 * lista de alumnos, y los números del curso. El engrane reúne en un renglón editar, color, duplicar,
 * archivar y borrar, la imagen de la tarjeta y las fechas y horario. Todos los íconos llevan globo.
 */
export function TarjetaCurso({
  id,
  materia,
  nombre,
  actividades,
  alumnos,
  porRevisar,
  color,
  imagen,
  avisosSinLeer = 0,
  inicio,
  fin,
  horario,
  cadaSemanas,
  periodo,
  asesorias,
  asignaturas = [],
  asignaturaId = "",
}: {
  id: string;
  materia: string;
  nombre: string;
  actividades: number;
  alumnos: number;
  porRevisar: number;
  color?: string;
  /** Versión de la imagen de la tarjeta (sin valor, solo el degradado). */
  imagen?: string;
  /** Mensajes de alumnos del curso que el profesor aún no abre (número en el sobre). */
  avisosSinLeer?: number;
  /** Fechas del curso (engrane) y su texto ya formateado. */
  inicio?: string;
  fin?: string;
  /** Horario de clase del curso (también en el engrane). */
  horario?: ClaseHorario[];
  cadaSemanas?: number;
  periodo?: string;
  /** Resumen de asesorías del curso: realizadas, minutos y próximas. */
  asesorias?: { realizadas: number; minutos: number; proximas: number };
  /** Asignaturas del profesor para enlazar el curso, y la que tiene ahora ("" si ninguna). */
  asignaturas?: AsignaturaOpcion[];
  asignaturaId?: string;
}) {
  const router = useRouter();
  const { t } = useTextos();
  const c = t.profesor.comun;
  const tc = t.profesor.tarjetaCurso;
  const tal = t.alumnosGrupo;
  const ta = t.archivados;
  const tas = t.asesorias;
  const tdu = t.copiar.curso;
  const [editando, setEditandoBase] = useState(false);
  const [asignatura, setAsignatura] = useState(asignaturaId);
  const setEditando = (si: boolean) => {
    setAsignatura(asignaturaId);
    setEditandoBase(si);
  };
  const [error, setError] = useState("");
  const [pendiente, iniciar] = useTransition();

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    setError("");
    iniciar(async () => {
      try {
        const r = await renombrarGrupo(id, String(datos.get("materia")), String(datos.get("nombre")), String(datos.get("asignatura") ?? ""));
        // "Crear asignatura nueva": pasa al alta de asignatura, que la enlaza a este curso.
        if (r.ir) return router.push(r.ir);
        setEditando(false);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : c.noSeGuardo);
      }
    });
  }

  function pintar(clave: string) {
    iniciar(async () => {
      try {
        await colorGrupo(id, clave);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : tc.noColor);
      }
    });
  }

  // Archivar no borra nada: el curso pasa a "Cursos archivados" en Configuración.
  function archivar() {
    iniciar(async () => {
      try {
        await archivarGrupo(id, true);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : ta.noSeArchivo);
      }
    });
  }

  // Duplicar: copia idéntica y vacía (sin alumnos, entregas ni calificaciones) con código nuevo.
  function duplicar() {
    const curso = `${materia} · ${nombre}`;
    if (!window.confirm(actividades > 0 ? formato(tdu.confirmar, { curso, n: actividades }) : formato(tdu.confirmar0, { curso }))) return;
    setError("");
    iniciar(async () => {
      const r = await duplicarGrupo(id);
      if ("error" in r) setError(r.error);
      else router.refresh();
    });
  }

  function borrar() {
    const aviso =
      actividades > 0
        ? formato(tc.confirmarConActividades, { curso: `${materia} · ${nombre}`, n: actividades })
        : formato(tc.confirmar, { curso: `${materia} · ${nombre}` });
    if (!window.confirm(aviso)) return;
    iniciar(async () => {
      try {
        await borrarGrupo(id);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : c.noSeBorro);
      }
    });
  }

  // Imagen de la tarjeta (engrane): se sube o se quita sin salir del panel.
  async function enviarImagen(datos: FormData) {
    setError("");
    iniciar(async () => {
      try {
        const r = await fetch(`/api/cursos/${encodeURIComponent(id)}/imagen`, { method: "POST", body: datos });
        const j = (await r.json().catch(() => ({}))) as { error?: string };
        if (!r.ok) {
          setError(j.error === "falta" ? tc.imagenFalta : j.error === "grande" ? tc.imagenGrande : j.error === "invalida" ? tc.imagenInvalida : tc.imagenError);
          return;
        }
        router.refresh();
      } catch {
        setError(tc.imagenError);
      }
    });
  }

  function subirImagen(archivo: File | undefined) {
    if (!archivo) return;
    if (archivo.size > MAX_BYTES_IMAGEN) return setError(tc.imagenGrande);
    const datos = new FormData();
    datos.set("archivo", archivo);
    enviarImagen(datos);
  }

  function quitarImagen() {
    const datos = new FormData();
    datos.set("accion", "quitar");
    enviarImagen(datos);
  }

  const srcImagen = imagen ? `/api/cursos/${encodeURIComponent(id)}/imagen?v=${encodeURIComponent(imagen)}` : undefined;

  // Lo que va arriba del engrane: las acciones del curso en un renglón y la imagen de la tarjeta.
  const encabezadoEngrane = (cerrar: () => void) => (
    <section className="mb-3 space-y-3 border-b border-slate-200 pb-3">
      <div>
        <p className="text-sm font-semibold text-slate-900">{tc.acciones}</p>
        <div className="mt-1 flex items-center gap-1">
          <BotonIcono
            etiqueta={tc.editar}
            globo="abajo-izq"
            onClick={() => {
              cerrar();
              setEditando(true);
            }}
            disabled={pendiente}
          >
            <IconoLapiz />
          </BotonIcono>
          <SelectorColor valor={color} etiqueta={tc.cambiarColor} onElegir={pintar} disabled={pendiente} globo="abajo" abajo />
          <BotonIcono etiqueta={tdu.duplicar} globo="abajo" onClick={duplicar} disabled={pendiente}>
            <IconoDuplicar />
          </BotonIcono>
          <BotonIcono etiqueta={ta.archivar} globo="abajo" onClick={archivar} disabled={pendiente}>
            <IconoArchivar />
          </BotonIcono>
          <BotonIcono etiqueta={tc.borrar} globo="abajo" peligro onClick={borrar} disabled={pendiente}>
            <IconoBasura />
          </BotonIcono>
        </div>
      </div>
      <div>
        <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
          <IconoImagen /> {tc.imagen}
        </p>
        <FranjaImagen color={color} src={srcImagen} className="mt-2 h-16 rounded-lg" />
        <div className="mt-2 flex flex-wrap gap-2">
          <label
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-tinta-50 hover:text-tinta-700 hover:ring-tinta-300 ${pendiente ? "pointer-events-none opacity-50" : ""}`}
          >
            <IconoImagen /> {imagen ? tc.cambiarImagen : tc.subirImagen}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              disabled={pendiente}
              onChange={(e) => {
                subirImagen(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {imagen && (
            <button
              type="button"
              onClick={quitarImagen}
              disabled={pendiente}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-error-suave hover:text-error disabled:opacity-50"
            >
              {tc.quitarImagen}
            </button>
          )}
        </div>
        <p className="mt-1 text-xs text-slate-500">{tc.imagenAyuda}</p>
        {error && <p className="mt-1 text-xs text-error">{error}</p>}
      </div>
    </section>
  );

  return (
    <div
      data-tarjeta-curso=""
      className={`relative flex min-w-0 flex-col overflow-visible rounded-2xl bg-white shadow-sm has-[[aria-expanded=true]]:z-40 ring-1 ring-slate-200 transition ${
        editando ? "" : "hover:-translate-y-0.5 hover:shadow-md hover:ring-tinta-300"
      } ${pendiente ? "opacity-60" : ""}`}
    >
      {editando ? (
        <form onSubmit={guardar} className="space-y-2 p-4">
          <label className="block text-xs font-medium text-slate-500">
            {c.materia}
            <input name="materia" defaultValue={materia} required autoFocus className={campoChico} />
          </label>
          <label className="block text-xs font-medium text-slate-500">
            {c.grupo}
            <input name="nombre" defaultValue={nombre} required className={campoChico} />
          </label>
          <SelectorAsignaturaCurso asignaturas={asignaturas} valor={asignatura} alCambiar={setAsignatura} chico />
          <Link
            href={`/profesor/grupos/${id}/alumnos`}
            className="flex items-center gap-2 rounded-md bg-tinta-50 px-2 py-1.5 text-xs font-medium text-tinta-700 hover:bg-tinta-100"
          >
            <IconoAlumnos /> {tal.enlaceEditar} →
          </Link>
          <div className="flex gap-2 pt-1">
            <Boton type="submit" disabled={pendiente} className="!px-3 !py-1.5">
              {c.guardar}
            </Boton>
            <Boton type="button" variante="secundario" onClick={() => setEditando(false)} className="!px-3 !py-1.5">
              {c.cancelar}
            </Boton>
          </div>
          {error && <p className="text-xs text-error">{error}</p>}
        </form>
      ) : (
        <>
          {/* El enlace cubre toda la tarjeta; los íconos quedan encima. */}
          <Link
            href={`/profesor/grupos/${id}`}
            className="block min-w-0 px-4 pt-4 pb-3 pr-14 after:absolute after:inset-0 after:rounded-2xl"
            title={`${materia} · ${nombre}`}
          >
            <span className="line-clamp-2 text-xs font-semibold uppercase tracking-wider text-tinta-600">{materia}</span>
            <span className="mt-0.5 block truncate text-lg font-semibold text-slate-900">{nombre}</span>
            <span className={`block truncate text-xs ${periodo ? "text-slate-500" : "text-slate-400 italic"}`}>{periodo ?? tc.sinFechas}</span>
          </Link>
          {/* Arriba a la derecha: el engrane con acciones, imagen, fechas y horario del curso. */}
          <div className="absolute top-3 right-3 z-30">
            <AjustesCurso
              grupoId={id}
              inicio={inicio}
              fin={fin}
              horario={horario}
              cadaSemanas={cadaSemanas}
              globo="abajo-der"
              angosto
              encabezado={encabezadoEngrane}
            />
          </div>
          {/* Al centro, sin texto: la imagen del curso teñida con el degradado de su color. */}
          <FranjaImagen color={color} src={srcImagen} className="h-28" />
          <div className="flex flex-col gap-2 px-3 pt-2 pb-3">
            {/* Primera línea: mensajes, calendario, asesorías y lista de alumnos. */}
            <div className="flex items-center gap-1">
              <SobreAvisos href={`/profesor/grupos/${id}/avisos`} sinLeer={avisosSinLeer} globo="arriba-izq" />
              <BotonCalendario href={`/profesor/agenda?curso=${id}`} etiqueta={tas.agendaBoton} pendientes={asesorias?.proximas ?? 0} globo="arriba" />
              <IconoAsesoriasCurso href={`/profesor/grupos/${id}/asesorias`} solicitadas={asesorias?.proximas ?? 0} />
              <Globo texto={tal.boton} lado="arriba">
                <Link
                  href={`/profesor/grupos/${id}/alumnos`}
                  aria-label={tal.boton}
                  className="relative z-10 inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-tinta-50 hover:text-tinta-700"
                >
                  <IconoAlumnos />
                </Link>
              </Globo>
            </div>
            <dl className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-sm">
              <div className="flex flex-row-reverse items-baseline justify-end gap-1">
                <dt className="whitespace-nowrap text-xs text-slate-500">{c.actividades}</dt>
                <dd className="text-lg font-semibold leading-none text-slate-900">{actividades}</dd>
              </div>
              <div className="flex flex-row-reverse items-baseline justify-end gap-1">
                <dt className="whitespace-nowrap text-xs text-slate-500">{c.alumnos}</dt>
                <dd className="text-lg font-semibold leading-none text-slate-900">{alumnos}</dd>
              </div>
              {porRevisar > 0 && (
                <div className="flex flex-row-reverse items-baseline justify-end gap-1">
                  <dt className="whitespace-nowrap text-xs text-slate-500">{tc.porRevisar}</dt>
                  <dd className="text-lg font-semibold leading-none text-aviso">{porRevisar}</dd>
                </div>
              )}
            </dl>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Franja de imagen de la tarjeta: degradado del claro al oscuro del color del curso, con trazos
 * suaves como de lápiz de color. Con imagen, la imagen queda debajo teñida por el degradado.
 */
function FranjaImagen({ color, src, className = "" }: { color?: string; src?: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: degradadoCurso(color) }} aria-hidden>
      {src && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
          <div className="absolute inset-0 mix-blend-multiply" style={{ background: degradadoCurso(color, true) }} />
        </>
      )}
      <div
        className="absolute inset-0 opacity-25 mix-blend-soft-light"
        style={{ backgroundImage: "repeating-linear-gradient(115deg, #fff 0 1px, transparent 1px 5px)" }}
      />
    </div>
  );
}

"use client";

// Recurso que acompaña a un grupo de reactivos cargados a plataforma: el audio que se escucha, el
// texto que se lee (con el original del examen a la mano) o la imagen que se observa.
import type { RecursoAlumno } from "@/lib/plataforma";
import { useTextos } from "./proveedor-textos";
import { BloquesManual } from "./bloques-manual";

const ICONO: Record<RecursoAlumno["tipo"], string> = { audio: "🎧", lectura: "📖", imagen: "🖼️", contenido: "📝" };

/** `impreso`: en el PDF no hay reproductor; el audio se anuncia para escucharlo en la plataforma. */
export function RecursoActividad({ recurso, impreso = false }: { recurso: RecursoAlumno; impreso?: boolean }) {
  const { t } = useTextos();
  const ti = t.importar;
  // Creación manual: el contenido que armó el profesor, tal cual, antes del reactivo que sigue.
  if (recurso.tipo === "contenido") {
    return (
      <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:p-5" aria-label={recurso.titulo || undefined}>
        <BloquesManual bloques={recurso.bloques ?? []} t={t.manual.vista} />
      </section>
    );
  }
  const indicacion = recurso.tipo === "audio" ? ti.escucha : recurso.tipo === "lectura" ? ti.lee : ti.observa;
  return (
    <section className="rounded-2xl bg-tinta-50 p-4 ring-1 ring-tinta-200 sm:p-5" aria-label={recurso.titulo}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className="text-base font-semibold text-tinta-900">
          <span aria-hidden>{ICONO[recurso.tipo]} </span>
          {recurso.titulo}
        </h3>
        <span className="text-xs font-medium uppercase tracking-wide text-tinta-700">{indicacion}</span>
      </div>
      {recurso.tipo === "audio" ? (
        <div className="mt-3 space-y-2">
          {recurso.texto && <p className="whitespace-pre-line text-sm text-slate-700">{recurso.texto}</p>}
          {impreso ? (
            <p className="rounded-lg bg-white px-3 py-2 text-sm text-tinta-800 ring-1 ring-tinta-200">🎧 {ti.audioImpreso}</p>
          ) : recurso.audio ? (
            recurso.video ? (
              <video controls preload="metadata" src={recurso.audio} className="w-full max-w-2xl rounded-lg bg-black" />
            ) : (
              <audio controls preload="metadata" src={recurso.audio} className="w-full max-w-2xl" />
            )
          ) : (
            <p className="rounded-lg bg-aviso-suave px-3 py-2 text-sm text-aviso">{ti.sinAudio}</p>
          )}
        </div>
      ) : recurso.tipo === "lectura" ? (
        <div className="mt-3 space-y-3">
          {recurso.texto && (
            <div className="max-h-[32rem] overflow-y-auto rounded-xl bg-white p-4 text-[15px] leading-relaxed text-slate-800 ring-1 ring-slate-200">
              {recurso.texto.split(/\n{1,}/).map((p, i) => (
                <p key={i} className="mb-2 last:mb-0">
                  {p}
                </p>
              ))}
            </div>
          )}
          {recurso.imagen &&
            (recurso.texto ? (
              <details className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
                <summary className="cursor-pointer text-sm font-medium text-tinta-700">{ti.verOriginal}</summary>
                <RecortesOriginales urls={[recurso.imagen, ...(recurso.imagenesExtra ?? [])]} titulo={recurso.titulo} ampliar={ti.ampliar} />
              </details>
            ) : (
              <RecortesOriginales urls={[recurso.imagen, ...(recurso.imagenesExtra ?? [])]} titulo={recurso.titulo} ampliar={ti.ampliar} />
            ))}
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {recurso.imagen && (
            <a href={recurso.imagen} target="_blank" rel="noopener" title={ti.ampliar} className="block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={recurso.imagen} alt={recurso.titulo} className="mx-auto max-h-[36rem] rounded-lg bg-white ring-1 ring-slate-200" />
            </a>
          )}
          {recurso.texto && !recurso.imagen && <p className="text-sm text-slate-700">{recurso.texto}</p>}
        </div>
      )}
    </section>
  );
}

/**
 * Recortes originales de una lectura o escenario (sin transcribir): a todo lo ancho, uno tras otro
 * si ocupaba varias páginas, y cada uno se abre en tamaño completo.
 */
function RecortesOriginales({ urls, titulo, ampliar }: { urls: string[]; titulo: string; ampliar: string }) {
  return (
    <div className="mt-2 space-y-2">
      {urls.map((u, i) => (
        <a key={u} href={u} target="_blank" rel="noopener" title={ampliar} className="block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={u} alt={urls.length > 1 ? `${titulo} (${i + 1}/${urls.length})` : titulo} className="w-full rounded-lg bg-white ring-1 ring-slate-200" />
        </a>
      ))}
    </div>
  );
}

/** Imágenes recortadas del examen que acompañan al enunciado de un reactivo. */
export function FigurasReactivo({ figuras }: { figuras: { url: string; etiqueta?: string }[] }) {
  return (
    <div className={`mt-3 grid gap-3 ${figuras.length > 1 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-1"}`}>
      {figuras.map((f, i) => (
        <figure key={i} className="rounded-lg bg-white p-2 ring-1 ring-slate-200">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={f.url} alt={f.etiqueta ?? ""} className="mx-auto max-h-56 w-auto object-contain" />
          {f.etiqueta && <figcaption className="mt-1 text-center text-sm font-semibold text-slate-700">{f.etiqueta}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

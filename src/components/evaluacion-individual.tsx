"use client";

// Evaluación (paso 5) de una actividad, un alumno a la vez: la hoja corregida en el visor de PDF a
// la izquierda y su evaluación a la derecha, con Anterior/Siguiente. "Revisar" abre la evaluación
// editable (puntos, comentarios y notas) sin salir de la vista; al guardar, el PDF se vuelve a pedir.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { Actividad, Alumno, Entrega } from "@/lib/tipos";
import { calificacion, calificada, escalaDe, formatoCal, puntosTotales } from "@/lib/estadisticas";
import { esPlataforma } from "@/lib/plataforma";
import { formato } from "@/lib/i18n/idiomas";
import { Basculante } from "./basculante";
import { RespuestasEntrega } from "./respuestas-entrega";
import { RevisionAlumno } from "./revision-alumno";
import { sinLatex } from "./texto-mat";
import { Boton, colorCalificacion } from "./ui";
import { VisorPdf } from "./visor-pdf";
import { useTextos } from "./proveedor-textos";

export type VistaEvaluacion = "individual" | "lista";

/** Basculante Individual / Lista general. Conserva el orden, el filtro y el alumno de la URL. */
export function SelectorVistaEvaluacion({ vista, consulta }: { vista: VistaEvaluacion; consulta: Record<string, string> }) {
  const te = useTextos().t.profesor.evaluacionIndividual;
  const router = useRouter();
  const ruta = usePathname();
  const [, iniciar] = useTransition();
  function cambiar(v: VistaEvaluacion) {
    const p = new URLSearchParams(consulta);
    p.delete("revisar");
    if (v === "individual") p.delete("vista");
    else p.set("vista", v);
    const q = p.toString();
    iniciar(() => router.replace(q ? `${ruta}?${q}` : ruta, { scroll: false }));
  }
  return (
    <Basculante<VistaEvaluacion>
      etiqueta={te.vista}
      valor={vista}
      onCambio={cambiar}
      opciones={[
        { valor: "individual", texto: te.individual },
        { valor: "lista", texto: te.lista },
      ]}
      className="mb-3"
    />
  );
}

/** Anterior · selector de alumno · Siguiente. Las flechas ← → del teclado también cambian de alumno. */
export function NavegacionAlumnos({
  posicion,
  total,
  anteriorHref,
  siguienteHref,
  alumnos,
  actual,
}: {
  posicion: number;
  total: number;
  anteriorHref?: string;
  siguienteHref?: string;
  alumnos: { matricula: string; nombre: string; href: string }[];
  actual: string;
}) {
  const te = useTextos().t.profesor.evaluacionIndividual;
  const router = useRouter();

  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null;
      if (e.altKey || e.ctrlKey || e.metaKey || el?.closest("input, textarea, select, [contenteditable=true], [role=radiogroup]")) return;
      const destino = e.key === "ArrowLeft" ? anteriorHref : e.key === "ArrowRight" ? siguienteHref : undefined;
      if (!destino) return;
      e.preventDefault();
      router.push(destino, { scroll: false });
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [anteriorHref, siguienteHref, router]);

  const boton = "inline-flex items-center gap-1 rounded-lg px-4 py-2 text-sm font-medium ring-1";
  const activo = `${boton} bg-white text-tinta-700 ring-slate-300 hover:bg-tinta-50`;
  const inactivo = `${boton} cursor-not-allowed bg-slate-50 text-slate-300 ring-slate-200`;
  return (
    <nav aria-label={te.irA} className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200">
      {anteriorHref ? (
        <Link href={anteriorHref} scroll={false} className={activo}>
          <span aria-hidden>←</span> {te.anterior}
        </Link>
      ) : (
        <span className={inactivo} aria-disabled>
          <span aria-hidden>←</span> {te.anterior}
        </span>
      )}
      <div className="order-first flex min-w-0 basis-full flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:order-none sm:flex-1 sm:basis-auto">
        <span className="text-sm text-slate-500">{formato(te.posicion, { i: posicion, n: total })}</span>
        <label className="sr-only" htmlFor="alumno-evaluacion">
          {te.irA}
        </label>
        <select
          id="alumno-evaluacion"
          value={actual}
          onChange={(e) => {
            const a = alumnos.find((x) => x.matricula === e.target.value);
            if (a) router.push(a.href, { scroll: false });
          }}
          className="max-w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm font-medium text-slate-800 outline-none focus:border-tinta-500 focus:ring-2 focus:ring-tinta-100"
        >
          {alumnos.map((a) => (
            <option key={a.matricula} value={a.matricula}>
              {a.nombre}
            </option>
          ))}
        </select>
      </div>
      {siguienteHref ? (
        <Link href={siguienteHref} scroll={false} className={`${activo} ml-auto sm:ml-0`}>
          {te.siguiente} <span aria-hidden>→</span>
        </Link>
      ) : (
        <span className={`${inactivo} ml-auto sm:ml-0`} aria-disabled>
          {te.siguiente} <span aria-hidden>→</span>
        </span>
      )}
    </nav>
  );
}

/** Pide el PDF y lo dibuja con pdf.js (también se ve en Android). `version` cambia al guardar la revisión. */
function VisorPdfUrl({ url, version, titulo }: { url: string; version: string; titulo: string }) {
  const te = useTextos().t.profesor.evaluacionIndividual;
  const [estado, setEstado] = useState<{ clave: string; blob?: Blob; error?: boolean }>({ clave: "" });
  const clave = `${url}|${version}`;

  useEffect(() => {
    let vigente = true;
    fetch(url, { cache: "no-store" })
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((blob) => vigente && setEstado({ clave, blob }))
      .catch(() => vigente && setEstado({ clave, error: true }));
    return () => {
      vigente = false;
    };
  }, [url, clave]);

  const enlace = (
    <a href={url} target="_blank" rel="noopener" className="font-medium text-tinta-700 hover:underline">
      {te.abrirPdf}
    </a>
  );
  // Mientras llega la nueva versión se sigue viendo la anterior (sin parpadeo al guardar).
  const vigente = estado.clave === clave || estado.blob ? estado : undefined;
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
        <span className="truncate text-slate-500">{titulo}</span>
        {enlace}
      </div>
      {vigente?.error ? (
        <p className="p-6 text-center text-sm text-slate-500">
          {te.pdfError} {enlace}
        </p>
      ) : vigente?.blob ? (
        <VisorPdf datos={vigente.blob} titulo={titulo} onError={() => setEstado({ clave, error: true })} />
      ) : (
        <div className="flex h-[50vh] items-center justify-center gap-3 text-sm text-slate-500">
          <span className="size-6 animate-spin rounded-full border-2 border-slate-300 border-t-tinta-600" aria-hidden />
          {te.cargandoPdf}
        </div>
      )}
    </div>
  );
}

/** Hoja (PDF o respuestas de plataforma) y evaluación de un alumno; "Revisar" la vuelve editable. */
export function EvaluacionIndividual({
  actividad,
  alumno,
  entrega,
  grupoTexto,
  conPdf,
  version,
  revisarInicial,
}: {
  actividad: Actividad;
  alumno: Alumno;
  entrega: Entrega;
  grupoTexto: string;
  conPdf: boolean;
  /** Cambia cuando cambian los puntos o comentarios guardados, para volver a pedir el PDF. */
  version: string;
  revisarInicial: boolean;
}) {
  const { t } = useTextos();
  const te = t.profesor.evaluacionIndividual;
  const tr = t.profesor.revision;
  const [revisando, setRevisando] = useState(revisarInicial);
  const escala = escalaDe(actividad);
  const evaluada = calificada(entrega);
  const cal = calificacion(actividad, entrega);
  const plataforma = esPlataforma(actividad);

  const hoja = conPdf ? (
    <VisorPdfUrl url={`/api/pdf/${actividad.id}/${encodeURIComponent(alumno.matricula)}`} version={version} titulo={`${alumno.nombre} · ${tr.pdfCorregido}`} />
  ) : plataforma ? (
    <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <RespuestasEntrega actividad={actividad} entrega={entrega} t={t} puntaje={!actividad.sinPuntaje} />
    </div>
  ) : (
    <p className="rounded-xl bg-white p-6 text-center text-sm text-slate-500 shadow-sm ring-1 ring-slate-200">{te.sinPdf}</p>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="min-w-0 lg:sticky lg:top-4 lg:self-start">{hoja}</div>
      {revisando ? (
        <RevisionAlumno
          actividad={actividad}
          alumno={alumno}
          entregaInicial={entrega}
          grupoTexto={grupoTexto}
          soloPanel
          alCerrar={() => setRevisando(false)}
        />
      ) : (
        <aside className="space-y-4">
          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-sm text-slate-500">{t.profesor.comun.calificacion}</p>
            <p className={`text-4xl font-semibold ${evaluada ? colorCalificacion(cal, escala) : "text-slate-400"}`}>
              {!evaluada ? "—" : actividad.sinPuntaje ? t.profesor.modalidad.sinPuntaje : formatoCal(cal, escala)}
              {evaluada && !actividad.sinPuntaje && <span className="text-base font-normal text-slate-400"> / {escala}</span>}
            </p>
            {!actividad.sinPuntaje && (
              <p className="text-xs text-slate-500">
                {formato(tr.dePuntos, { n: entrega.resultados.reduce((s, r) => s + r.puntosObtenidos, 0), total: puntosTotales(actividad) })}
              </p>
            )}
            <Boton onClick={() => setRevisando(true)} className="mt-4 w-full">
              ✎ {te.revisar}
            </Boton>
            <p className="mt-2 text-xs text-slate-500">{te.ayudaRevisar}</p>
          </div>

          <div className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
            <h2 className="border-b border-slate-100 px-5 py-3 text-sm font-semibold">{te.puntos}</h2>
            <ul className="divide-y divide-slate-100">
              {actividad.reactivos.map((r) => {
                const res = entrega.resultados.find((x) => x.numero === r.numero);
                if (!res) return null;
                return (
                  <li key={r.numero} className={`px-5 py-2.5 text-sm ${res.confianza === "baja" ? "bg-aviso-suave/40" : ""}`}>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{r.numero}.</span>
                      <span className="flex-1 truncate text-slate-600" title={sinLatex(r.enunciado)}>
                        {r.tema}
                      </span>
                      {!actividad.sinPuntaje && (
                        <span className="font-mono text-xs text-slate-700">
                          {res.puntosObtenidos} / {r.puntos}
                        </span>
                      )}
                    </div>
                    {res.comentario && <p className="mt-1 text-xs text-slate-500">{res.comentario}</p>}
                  </li>
                );
              })}
            </ul>
          </div>

          {(entrega.positivos.length > 0 || entrega.mejoras.length > 0) && (
            <div className="rounded-xl bg-white p-5 text-sm shadow-sm ring-1 ring-slate-200">
              {entrega.positivos.length > 0 && (
                <>
                  <p className="font-semibold text-acierto">{tr.positivos}</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-700">
                    {entrega.positivos.map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                </>
              )}
              {entrega.mejoras.length > 0 && (
                <>
                  <p className={`font-semibold text-error ${entrega.positivos.length ? "mt-3" : ""}`}>{tr.mejoras}</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-700">
                    {entrega.mejoras.map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </aside>
      )}
    </div>
  );
}

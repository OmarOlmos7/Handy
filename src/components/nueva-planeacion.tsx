"use client";

// Nueva planeación didáctica: indicaciones para la IA, documentos del curso (cada uno con su tipo),
// el curso y la asignatura ya dados de alta (con sus fechas), el catálogo de tipos de actividad y
// las instrucciones por tipo. Al terminar abre la tabla de planeación.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { formato } from "@/lib/i18n/idiomas";
import { CATALOGO_INICIAL, TIPOS_CATALOGO, type TipoCatalogo } from "@/lib/catalogo-planeacion";
import { CLASES_DOCUMENTO, MAX_BYTES_DOCUMENTO, MAX_BYTES_PLANEACION, MAX_DOCUMENTOS } from "@/lib/planeacion";
import type { ClaseDocumentoPlaneacion } from "@/lib/tipos";
import { useTextos } from "./proveedor-textos";
import { Boton, campo } from "./ui";

interface Documento {
  archivo: File;
  clase: ClaseDocumentoPlaneacion;
}

/** Tipo probable por el nombre del archivo; un PDF grande casi siempre es el libro de texto. */
function claseProbable(f: File): ClaseDocumentoPlaneacion {
  const n = f.name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
  if (/syllabus|silabo/.test(n)) return "syllabus";
  if (/programa|sintetico|plan de estudio/.test(n)) return "programa";
  if (/temario|contenido|indice/.test(n)) return "temario";
  if (/libro|texto|book|cuaderno/.test(n) || (f.type === "application/pdf" && f.size > 8 * 1024 * 1024)) return "libro";
  return "trabajo";
}

/** Curso del profesor donde se puede dar de alta la planeación. */
export interface CursoPlaneacion {
  id: string;
  materia: string;
  nombre: string;
  asignaturaId?: string;
  inicio?: string;
  fin?: string;
  /** Planeación que ya tiene el curso (la más reciente). */
  planId?: string;
}

export function NuevaPlaneacion({ cursos, asignaturas, cursoInicial }: { cursos: CursoPlaneacion[]; asignaturas: { id: string; nombre: string; unidades: number }[]; cursoInicial?: string }) {
  const router = useRouter();
  const { t } = useTextos();
  const tp = t.planeacion;
  const primero = cursos.find((c) => c.id === cursoInicial) ?? cursos[0];
  const [cursoId, setCursoId] = useState(primero?.id ?? "");
  const [asignaturaId, setAsignaturaId] = useState(primero?.asignaturaId ?? "");
  const curso = cursos.find((c) => c.id === cursoId);
  // Al cambiar de curso se propone su asignatura (o se deja vacía para elegirla).
  function elegirCurso(id: string) {
    setCursoId(id);
    setAsignaturaId(cursos.find((c) => c.id === id)?.asignaturaId ?? "");
  }
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [catalogo, setCatalogo] = useState<TipoCatalogo[]>(CATALOGO_INICIAL);
  const [estado, setEstado] = useState<"listo" | "enviando" | "error">("listo");
  const [mensaje, setMensaje] = useState("");
  const entrada = useRef<HTMLInputElement>(null);

  function agregar(lista: FileList | null) {
    if (!lista) return;
    const nuevos = Array.from(lista).map((archivo) => ({ archivo, clase: claseProbable(archivo) }));
    setDocumentos((d) => [...d, ...nuevos].slice(0, MAX_DOCUMENTOS));
    if (entrada.current) entrada.current.value = "";
  }

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (documentos.length === 0) {
      setEstado("error");
      setMensaje(tp.errores.sinDocumentos);
      return;
    }
    // Se revisa el tamaño antes de subir: así no se espera la subida completa para saber que no cabe.
    const grande = documentos.find((d) => d.archivo.size > MAX_BYTES_DOCUMENTO);
    const total = documentos.reduce((s, d) => s + d.archivo.size, 0);
    if (grande || total > MAX_BYTES_PLANEACION) {
      setEstado("error");
      setMensaje(grande ? formato(tp.errores.archivoGrande, { nombre: grande.archivo.name }) : tp.errores.total);
      return;
    }
    const datos = new FormData(e.currentTarget);
    datos.delete("seleccion");
    datos.set("catalogo", catalogo.join(","));
    for (const d of documentos) {
      datos.append("archivos", d.archivo);
      datos.append("clases", d.clase);
    }
    setEstado("enviando");
    setMensaje("");
    try {
      const r = await fetch("/api/planeacion", { method: "POST", body: datos });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? tp.errores.noSeLeyo);
      router.push(`/profesor/planeacion/${j.id}`);
    } catch (err) {
      setEstado("error");
      setMensaje(err instanceof Error ? err.message : tp.errores.noSeLeyo);
    }
  }

  const enviando = estado === "enviando";
  return (
    <form onSubmit={enviar} className="space-y-5">
      <section className="space-y-2 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-900">{tp.nueva.paso1}</h2>
        <label className="block text-sm font-medium text-slate-700">
          {tp.nueva.prompt}
          <textarea name="indicaciones" rows={4} maxLength={4000} className={campo} placeholder={tp.nueva.promptEjemplo} disabled={enviando} />
          <span className="mt-1 block text-xs font-normal text-slate-500">{tp.nueva.promptAyuda}</span>
        </label>
      </section>

      <section className="space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-900">{tp.nueva.paso2}</h2>
        <p className="text-sm text-slate-600">{tp.nueva.documentosAyuda}</p>
        {/* Línea de carga: un botón para elegir archivos y, abajo, una línea por documento con su tipo. */}
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2">
          <input
            ref={entrada}
            name="seleccion"
            type="file"
            multiple
            accept=".pdf,.docx,.txt,.md,application/pdf"
            disabled={enviando || documentos.length >= MAX_DOCUMENTOS}
            onChange={(e) => agregar(e.target.files)}
            className="min-w-0 flex-1 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-tinta-600 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white hover:file:bg-tinta-700"
            aria-label={tp.nueva.agregar}
          />
          <span className="text-xs text-slate-500">
            {documentos.length} / {MAX_DOCUMENTOS}
          </span>
        </div>
        {documentos.length === 0 ? (
          <p className="text-sm text-slate-500">{tp.nueva.sinDocumentos}</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-lg ring-1 ring-slate-200">
            {documentos.map((d, i) => (
              <li key={`${d.archivo.name}-${i}`} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
                <span aria-hidden>{d.clase === "libro" ? "📘" : "📄"}</span>
                <span className="min-w-0 flex-1 truncate font-medium text-slate-800" title={d.archivo.name}>
                  {d.archivo.name}
                  <span className="ml-2 text-xs font-normal text-slate-500">{formato(tp.nueva.tamano, { mb: (d.archivo.size / 1024 / 1024).toFixed(1) })}</span>
                </span>
                <select
                  value={d.clase}
                  disabled={enviando}
                  aria-label={tp.nueva.clase}
                  onChange={(e) => setDocumentos((ds) => ds.map((x, j) => (j === i ? { ...x, clase: e.target.value as ClaseDocumentoPlaneacion } : x)))}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm"
                >
                  {CLASES_DOCUMENTO.map((c) => (
                    <option key={c} value={c}>
                      {tp.clases[c]}
                    </option>
                  ))}
                </select>
                <button type="button" disabled={enviando} onClick={() => setDocumentos((ds) => ds.filter((_, j) => j !== i))} className="text-sm text-rose-700 hover:underline">
                  {tp.nueva.quitar}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-900">{tp.nueva.paso3}</h2>
        {cursos.length === 0 ? (
          // Sin curso no hay dónde dar de alta la planeación: ligas para crear asignatura y curso.
          <div className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
            <p>{tp.nueva.sinCurso}</p>
            <p className="mt-2 flex flex-wrap gap-4 font-medium">
              <Link href="/profesor/asignaturas/nueva" className="text-tinta-700 underline">
                {tp.nueva.crearAsignatura}
              </Link>
              <Link href="/profesor/grupos/nuevo" className="text-tinta-700 underline">
                {tp.nueva.crearCurso}
              </Link>
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                {tp.nueva.curso}
                <select name="grupoId" required value={cursoId} onChange={(e) => elegirCurso(e.target.value)} className={campo} disabled={enviando}>
                  {cursos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.materia} · {c.nombre}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                {tp.nueva.asignatura}
                <select name="asignaturaId" required value={asignaturaId} onChange={(e) => setAsignaturaId(e.target.value)} className={campo} disabled={enviando}>
                  <option value="">{tp.nueva.eligeAsignatura}</option>
                  {asignaturas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nombre}
                      {a.unidades ? ` · ${formato(tp.nueva.unidades, { n: a.unidades })}` : ""}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-xs font-normal text-slate-500">
                  {tp.nueva.asignaturaAyuda}{" "}
                  <Link href="/profesor/asignaturas/nueva" className="text-tinta-700 underline">
                    {tp.nueva.crearAsignatura}
                  </Link>
                </span>
              </label>
            </div>
            {curso?.planId && (
              <p className="rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-900 ring-1 ring-sky-200">
                {tp.nueva.yaTiene}{" "}
                <Link href={`/profesor/planeacion/${curso.planId}`} className="font-semibold underline">
                  {tp.nueva.abrirla}
                </Link>
              </p>
            )}
            {/* Fechas del curso (su línea de tiempo); se pueden ajustar aquí. */}
            <div key={cursoId} className="grid gap-4 sm:grid-cols-3">
              <label className="block text-sm font-medium text-slate-700">
                {tp.nueva.inicio}
                <input name="inicio" type="date" required defaultValue={curso?.inicio} className={campo} disabled={enviando} />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                {tp.nueva.fin}
                <input name="fin" type="date" required defaultValue={curso?.fin} className={campo} disabled={enviando} />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                {tp.nueva.nivel}
                <input name="nivel" maxLength={120} className={campo} placeholder={tp.nueva.nivelEjemplo} disabled={enviando} />
              </label>
            </div>
          </>
        )}
      </section>

      <section className="space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-900">{tp.nueva.paso4}</h2>
        <p className="text-sm text-slate-600">{tp.nueva.catalogoAyuda}</p>
        <CasillasCatalogo valor={catalogo} onCambio={setCatalogo} disabled={enviando} />
      </section>

      <section className="space-y-2 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-semibold text-slate-900">{tp.nueva.paso5}</h2>
        <label className="block text-sm font-medium text-slate-700">
          {tp.nueva.instruccionesTipos}
          <textarea name="instruccionesActividades" rows={3} maxLength={2000} className={campo} placeholder={tp.nueva.instruccionesEjemplo} disabled={enviando} />
          <span className="mt-1 block text-xs font-normal text-slate-500">{tp.nueva.instruccionesAyuda}</span>
        </label>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Boton type="submit" disabled={enviando || cursos.length === 0}>
          <IconoIA /> {enviando ? tp.nueva.creando : tp.nueva.crear}
        </Boton>
        {enviando && <span className="text-sm text-slate-600">{tp.nueva.creandoAyuda}</span>}
        {estado === "error" && mensaje && (
          <p role="alert" className="text-sm text-rose-700">
            {mensaje}
          </p>
        )}
      </div>
    </form>
  );
}

/** Etiquetas del catálogo de tipos de actividad con casilla (Nueva planeación y la tabla). */
export function CasillasCatalogo({ valor, onCambio, disabled }: { valor: TipoCatalogo[]; onCambio: (v: TipoCatalogo[]) => void; disabled?: boolean }) {
  const { t } = useTextos();
  const tp = t.planeacion;
  const marcados = new Set(valor);
  const cambiar = (tipo: TipoCatalogo, si: boolean) => {
    const nuevo = new Set(marcados);
    if (si) nuevo.add(tipo);
    else nuevo.delete(tipo);
    onCambio(TIPOS_CATALOGO.filter((x) => nuevo.has(x)));
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {TIPOS_CATALOGO.map((tipo) => {
          const si = marcados.has(tipo);
          return (
            <label
              key={tipo}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-sm ring-1 transition ${si ? "bg-tinta-50 font-medium text-tinta-900 ring-tinta-500" : "bg-white text-slate-600 ring-slate-300 hover:bg-slate-50"}`}
            >
              <input type="checkbox" checked={si} disabled={disabled} onChange={(e) => cambiar(tipo, e.target.checked)} className="accent-tinta-600" />
              {tp.catalogo.tipos[tipo]}
            </label>
          );
        })}
      </div>
      <div className="flex gap-3 text-xs">
        <button type="button" disabled={disabled} onClick={() => onCambio([...TIPOS_CATALOGO])} className="text-tinta-700 hover:underline">
          {tp.nueva.todos}
        </button>
        <button type="button" disabled={disabled} onClick={() => onCambio([])} className="text-slate-600 hover:underline">
          {tp.nueva.ninguno}
        </button>
      </div>
    </div>
  );
}

/** Ícono "iA": chispa con las letras, para la planeación con IA. */
export function IconoIA({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`shrink-0 ${className}`}>
      <rect x="1.5" y="3.5" width="21" height="17" rx="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <text x="12" y="16.3" textAnchor="middle" fontSize="10.5" fontWeight="700" fontFamily="system-ui, sans-serif" fill="currentColor">
        iA
      </text>
    </svg>
  );
}

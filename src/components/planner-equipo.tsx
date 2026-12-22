"use client";

// iEureka planner de un equipo: resumen, diagrama de Gantt (o lista) de las actividades del equipo,
// alta y edición de actividades (nombre corto, descripción, fechas, responsable, avance, archivos y
// ligas a OneDrive o Google Drive) y el chat de comentarios de cada actividad para documentar mejoras.
// Los integrantes editan; los profesores evaluadores ven y comentan. Las cuentas vienen de lib/planner.
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ACEPTA_ARCHIVOS, ICONO_CLASE, MAX_BYTES_ARCHIVO } from "@/lib/contenido";
import { formato } from "@/lib/i18n/idiomas";
import {
  MAX_ANEXOS_TAREA,
  MAX_COMENTARIO,
  MAX_DESCRIPCION,
  MAX_LIGAS,
  MAX_NOMBRE,
  MAX_TAREAS_EQUIPO,
  barraGantt,
  diasEntre,
  escalaGantt,
  estadoTarea,
  limpiarLiga,
  resumenPlanner,
  type EstadoTarea,
  type HitoGantt,
} from "@/lib/planner";
import type { ComentarioPlanner, LigaPlanner, TareaPlanner } from "@/lib/tipos";
import { useErrorArchivos } from "./alta-contenido";
import { useTextos } from "./proveedor-textos";
import { Boton, Insignia, campo, fechaLarga, type Tono } from "./ui";

export interface Integrante {
  matricula: string;
  nombre: string;
}

const COLOR_ESTADO: Record<EstadoTarea, { barra: string; relleno: string; tono: Tono; punto: string }> = {
  pendiente: { barra: "bg-slate-200 ring-slate-300", relleno: "bg-slate-400", tono: "gris", punto: "bg-slate-400" },
  en_curso: { barra: "bg-tinta-100 ring-tinta-300", relleno: "bg-tinta-500", tono: "azul", punto: "bg-tinta-500" },
  atrasada: { barra: "bg-error-suave ring-red-300", relleno: "bg-red-500", tono: "rojo", punto: "bg-red-500" },
  terminada: { barra: "bg-acierto-suave ring-emerald-300", relleno: "bg-emerald-500", tono: "verde", punto: "bg-emerald-500" },
};

const ICONO_LIGA: Record<LigaPlanner["servicio"], string> = { onedrive: "☁️", drive: "🟢", otra: "🔗" };

export function PlannerEquipo({
  proyectoId,
  equipoId,
  integrantes,
  tareas,
  hitos,
  hoy,
  puedeEditar,
  yo,
  moderador,
  nombres,
}: {
  proyectoId: string;
  equipoId: string;
  integrantes: Integrante[];
  tareas: TareaPlanner[];
  hitos: HitoGantt[];
  hoy: string;
  /** true para los integrantes del equipo (dan de alta, editan y borran actividades). */
  puedeEditar: boolean;
  /** Quién comenta: "alumno:<matrícula>" o "profesor:<id>". */
  yo: string;
  /** true para el profesor del curso: puede borrar cualquier comentario. */
  moderador: boolean;
  /** Nombres por "alumno:<matrícula>" y "profesor:<id>". */
  nombres: Record<string, string>;
}) {
  const { t, locale } = useTextos();
  const tp = t.planner;
  const router = useRouter();
  const [vista, setVista] = useState<"gantt" | "lista">("gantt");
  const [editando, setEditando] = useState<TareaPlanner | "nueva" | null>(null);
  const [abierta, setAbierta] = useState<string | null>(null);
  const resumen = resumenPlanner(tareas, hoy);
  const detalle = tareas.find((x) => x.id === abierta);

  // Con el chat abierto, se refresca cada 20 s para ver los comentarios de los demás.
  useEffect(() => {
    if (!abierta) return;
    const intervalo = setInterval(() => router.refresh(), 20_000);
    return () => clearInterval(intervalo);
  }, [abierta, router]);

  const nombreDe = (clave: string) => nombres[clave] ?? "—";

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Dato etiqueta={tp.resumen.total} valor={resumen.total} />
        <Dato etiqueta={tp.resumen.terminadas} valor={resumen.terminadas} color="text-emerald-700" />
        <Dato etiqueta={tp.resumen.enCurso} valor={resumen.enCurso} color="text-tinta-700" />
        <Dato etiqueta={tp.resumen.atrasadas} valor={resumen.atrasadas} color={resumen.atrasadas ? "text-red-600" : undefined} />
        <Dato etiqueta={tp.resumen.comentarios} valor={resumen.comentarios} />
        <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs text-slate-500">{tp.resumen.avance}</p>
          <p className="text-2xl font-semibold text-slate-900">{resumen.avance}%</p>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${resumen.avance}%` }} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg bg-slate-100 p-1 text-sm" role="tablist">
          {(["gantt", "lista"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={vista === v}
              onClick={() => setVista(v)}
              className={`rounded-md px-3 py-1.5 font-medium transition ${vista === v ? "bg-white text-tinta-700 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
            >
              {v === "gantt" ? "📊 " : "📋 "}
              {tp.vistas[v]}
            </button>
          ))}
        </div>
        <ul className="flex flex-wrap gap-3 text-xs text-slate-600">
          {(Object.keys(COLOR_ESTADO) as EstadoTarea[]).map((e) => (
            <li key={e} className="inline-flex items-center gap-1.5">
              <span className={`size-2.5 rounded-full ${COLOR_ESTADO[e].punto}`} aria-hidden />
              {tp.estados[e]}
            </li>
          ))}
        </ul>
        {puedeEditar && (
          <Boton type="button" className="ml-auto" onClick={() => setEditando("nueva")} disabled={tareas.length >= MAX_TAREAS_EQUIPO}>
            ＋ {tp.nueva}
          </Boton>
        )}
      </div>

      {tareas.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-center text-sm text-slate-500 shadow-sm ring-1 ring-slate-200">{puedeEditar ? tp.vacio : tp.vacioProfesor}</p>
      ) : vista === "gantt" ? (
        <Gantt tareas={tareas} hitos={hitos} hoy={hoy} locale={locale} nombreDe={nombreDe} onAbrir={setAbierta} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {tareas.map((x) => (
            <li key={x.id}>
              <TarjetaTarea tarea={x} hoy={hoy} locale={locale} nombreDe={nombreDe} onAbrir={() => setAbierta(x.id)} />
            </li>
          ))}
        </ul>
      )}

      {detalle && (
        <Detalle
          key={detalle.id}
          proyectoId={proyectoId}
          equipoId={equipoId}
          tarea={detalle}
          hoy={hoy}
          puedeEditar={puedeEditar}
          yo={yo}
          moderador={moderador}
          nombreDe={nombreDe}
          onCerrar={() => setAbierta(null)}
          onEditar={() => {
            setEditando(detalle);
            setAbierta(null);
          }}
        />
      )}
      {editando && (
        <FormularioTarea
          proyectoId={proyectoId}
          equipoId={equipoId}
          tarea={editando === "nueva" ? undefined : editando}
          integrantes={integrantes}
          hoy={hoy}
          onCerrar={() => setEditando(null)}
        />
      )}
    </div>
  );
}

function Dato({ etiqueta, valor, color = "text-slate-900" }: { etiqueta: string; valor: number; color?: string }) {
  return (
    <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
      <p className="text-xs text-slate-500">{etiqueta}</p>
      <p className={`text-2xl font-semibold ${color}`}>{valor}</p>
    </div>
  );
}

function diaCorto(fecha: string, locale: string, conMes: boolean) {
  const d = new Date(`${fecha}T00:00:00Z`);
  return d.toLocaleDateString(locale, conMes ? { day: "numeric", month: "short", timeZone: "UTC" } : { day: "numeric", timeZone: "UTC" });
}

/** Diagrama de Gantt: una fila por actividad, barras con su avance, hitos de las etapas y la línea de hoy. */
function Gantt({
  tareas,
  hitos,
  hoy,
  locale,
  nombreDe,
  onAbrir,
}: {
  tareas: TareaPlanner[];
  hitos: HitoGantt[];
  hoy: string;
  locale: string;
  nombreDe: (clave: string) => string;
  onAbrir: (id: string) => void;
}) {
  const { t } = useTextos();
  const tg = t.planner.gantt;
  const escala = useMemo(() => escalaGantt(tareas, hitos, hoy), [tareas, hitos, hoy]);
  const anchoDia = escala.paso === 1 ? 40 : escala.paso === 7 ? 14 : 8;
  const minimo = Math.max(560, escala.dias * anchoDia);
  const lineas = (
    <>
      {escala.marcas.map((m) => (
        <span key={m.fecha} className="absolute inset-y-0 border-l border-slate-100" style={{ left: `${m.izquierda}%` }} aria-hidden />
      ))}
      {hitos.map((h) => (
        <span key={h.fecha + h.nombre} className="absolute inset-y-0 border-l-2 border-dashed border-amber-400" style={{ left: `${barraGantt(escala, h.fecha, h.fecha).izquierda + 50 / escala.dias}%` }} aria-hidden />
      ))}
      {escala.hoy !== null && <span className="absolute inset-y-0 z-10 w-0.5 bg-red-500" style={{ left: `${escala.hoy}%` }} aria-hidden />}
    </>
  );
  return (
    <section className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200" aria-label={tg.titulo}>
      <div className="overflow-x-auto">
        <div className="grid grid-cols-[10rem_1fr] sm:grid-cols-[14rem_1fr]" style={{ minWidth: `calc(${minimo}px + 10rem)` }}>
          {/* Encabezado: meses y marcas de días o semanas */}
          <div className="sticky left-0 z-20 border-b border-r border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">{tg.actividad}</div>
          <div className="relative h-12 border-b border-slate-200 bg-slate-50 text-[11px] text-slate-500">
            {escala.marcas.map((m) => (
              <span key={m.fecha} className="absolute top-0 flex h-full flex-col justify-between border-l border-slate-200 px-1 py-1" style={{ left: `${m.izquierda}%` }}>
                <span className="font-semibold whitespace-nowrap text-slate-700">{m.mes ? new Date(`${m.fecha}T00:00:00Z`).toLocaleDateString(locale, { month: "short", year: "2-digit", timeZone: "UTC" }) : " "}</span>
                <span className={m.fecha === hoy ? "font-bold text-red-600" : ""}>{diaCorto(m.fecha, locale, false)}</span>
              </span>
            ))}
            {escala.hoy !== null && (
              <span className="absolute -bottom-0 z-10 -translate-x-1/2 rounded bg-red-500 px-1 text-[10px] font-semibold text-white" style={{ left: `${escala.hoy}%` }}>
                {tg.hoy}
              </span>
            )}
            {hitos.map((h) => (
              <span
                key={h.fecha + h.nombre}
                title={formato(tg.hito, { nombre: h.nombre })}
                className="absolute top-0 z-10 -translate-x-1/2 text-amber-500"
                style={{ left: `${barraGantt(escala, h.fecha, h.fecha).izquierda + 50 / escala.dias}%` }}
              >
                ◆
              </span>
            ))}
          </div>
          {tareas.map((x) => {
            const estado = estadoTarea(x, hoy);
            const c = COLOR_ESTADO[estado];
            const b = barraGantt(escala, x.inicio, x.fin);
            const dias = diasEntre(x.inicio, x.fin) + 1;
            const responsable = x.responsable ? nombreDe(`alumno:${x.responsable}`) : "";
            return (
              <div key={x.id} className="contents">
                <button
                  type="button"
                  onClick={() => onAbrir(x.id)}
                  className="sticky left-0 z-20 flex min-w-0 flex-col items-start border-b border-r border-slate-100 bg-white px-3 py-2 text-left hover:bg-slate-50"
                >
                  <span className="flex w-full items-center gap-1.5">
                    <span className={`size-2 shrink-0 rounded-full ${c.punto}`} aria-hidden />
                    <span className="truncate text-sm font-medium text-slate-900">{x.nombre}</span>
                  </span>
                  <span className="w-full truncate text-xs text-slate-500">
                    {responsable || "—"}
                    {x.comentarios.length > 0 && ` · 💬 ${x.comentarios.length}`}
                  </span>
                </button>
                <div className="relative h-12 border-b border-slate-100">
                  {lineas}
                  <button
                    type="button"
                    onClick={() => onAbrir(x.id)}
                    title={`${x.nombre} · ${fechaLarga(x.inicio, locale)} – ${fechaLarga(x.fin, locale)} · ${x.avance}%`}
                    className={`absolute top-2.5 z-[5] flex h-7 items-center overflow-hidden rounded-md ring-1 transition hover:brightness-95 ${c.barra}`}
                    style={{ left: `${b.izquierda}%`, width: `max(${b.ancho}%, 10px)` }}
                  >
                    <span className={`absolute inset-y-0 left-0 ${c.relleno} opacity-80`} style={{ width: `${x.avance}%` }} aria-hidden />
                    <span className="relative truncate px-2 text-xs font-medium text-slate-900">
                      {x.nombre} · {dias === 1 ? tg.dia : formato(tg.dias, { n: dias })} · {x.avance}%
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {hitos.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 px-4 py-2 text-xs text-slate-600">
          {hitos.map((h) => (
            <li key={h.fecha + h.nombre}>
              <span className="text-amber-500">◆</span> {fechaLarga(h.fecha, locale)} · {h.nombre}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TarjetaTarea({
  tarea: x,
  hoy,
  locale,
  nombreDe,
  onAbrir,
}: {
  tarea: TareaPlanner;
  hoy: string;
  locale: string;
  nombreDe: (clave: string) => string;
  onAbrir: () => void;
}) {
  const tp = useTextos().t.planner;
  const estado = estadoTarea(x, hoy);
  return (
    <button type="button" onClick={onAbrir} className="block w-full rounded-xl bg-white p-4 text-left shadow-sm ring-1 ring-slate-200 transition hover:ring-tinta-300">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold text-slate-900">{x.nombre}</p>
        <Insignia tono={COLOR_ESTADO[estado].tono}>{tp.estados[estado]}</Insignia>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {formato(tp.detalle.fechas, { inicio: fechaLarga(x.inicio, locale), fin: fechaLarga(x.fin, locale) })} ·{" "}
        {formato(tp.detalle.responsable, { nombre: x.responsable ? nombreDe(`alumno:${x.responsable}`) : tp.campos.sinResponsable })}
      </p>
      {x.descripcion && <p className="mt-2 line-clamp-2 text-sm text-slate-600">{x.descripcion}</p>}
      <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
          <div className={`h-full rounded-full ${COLOR_ESTADO[estado].relleno}`} style={{ width: `${x.avance}%` }} />
        </div>
        <span>{x.avance}%</span>
        {x.anexos.length + x.ligas.length > 0 && <span>📎 {x.anexos.length + x.ligas.length}</span>}
        <span>💬 {x.comentarios.length}</span>
      </div>
    </button>
  );
}

/** Ventana sobre la página (detalle o formulario). Se cierra con Esc o con el fondo. */
function Ventana({ titulo, onCerrar, children, ancho = "max-w-2xl" }: { titulo: string; onCerrar: () => void; children: React.ReactNode; ancho?: string }) {
  const tp = useTextos().t.planner;
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCerrar]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4" onClick={onCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className={`flex max-h-[92vh] w-full ${ancho} flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
          <h2 className="truncate text-lg font-semibold text-slate-900">{titulo}</h2>
          <button type="button" onClick={onCerrar} className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100" aria-label={tp.chat.cerrar}>
            ✕
          </button>
        </header>
        <div className="overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

async function enviarPlanner(proyectoId: string, datos: FormData): Promise<string | undefined> {
  const r = await fetch(`/api/proyectos/${proyectoId}/planner`, { method: "POST", body: datos });
  if (r.ok) return undefined;
  const j = await r.json().catch(() => ({}));
  return String(j.error || "general");
}

function Detalle({
  proyectoId,
  equipoId,
  tarea: x,
  hoy,
  puedeEditar,
  yo,
  moderador,
  nombreDe,
  onCerrar,
  onEditar,
}: {
  proyectoId: string;
  equipoId: string;
  tarea: TareaPlanner;
  hoy: string;
  puedeEditar: boolean;
  yo: string;
  moderador: boolean;
  nombreDe: (clave: string) => string;
  onCerrar: () => void;
  onEditar: () => void;
}) {
  const { t, locale } = useTextos();
  const tp = t.planner;
  const router = useRouter();
  const estado = estadoTarea(x, hoy);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const fin = useRef<HTMLLIElement>(null);
  const cuantos = x.comentarios.length;
  // Entre llaves: en Chromium reciente scrollIntoView devuelve una promesa, que React tomaría como limpieza.
  useEffect(() => {
    fin.current?.scrollIntoView({ block: "nearest" });
  }, [cuantos]);

  const mensajeError = (e: string) => (e in tp.errores ? formato(tp.errores[e as keyof typeof tp.errores], { n: MAX_ANEXOS_TAREA }) : e);

  async function accion(campos: Record<string, string>) {
    setEnviando(true);
    setError("");
    const datos = new FormData();
    datos.set("equipo", equipoId);
    datos.set("tarea", x.id);
    for (const [k, v] of Object.entries(campos)) datos.set(k, v);
    const e = await enviarPlanner(proyectoId, datos);
    setEnviando(false);
    if (e) {
      setError(mensajeError(e));
      return false;
    }
    router.refresh();
    return true;
  }

  async function comentar() {
    if (!texto.trim()) return setError(tp.errores.vacio);
    if (await accion({ accion: "comentar", texto })) setTexto("");
  }

  async function borrar() {
    if (!confirm(formato(tp.confirmarBorrar, { nombre: x.nombre }))) return;
    if (await accion({ accion: "borrar" })) onCerrar();
  }

  const esMio = (c: ComentarioPlanner) => `${c.rol}:${c.autor}` === yo;

  return (
    <Ventana titulo={x.nombre} onCerrar={onCerrar}>
      <div className="space-y-4 px-5 py-4">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <Insignia tono={COLOR_ESTADO[estado].tono}>{tp.estados[estado]}</Insignia>
          <span>{formato(tp.detalle.fechas, { inicio: fechaLarga(x.inicio, locale), fin: fechaLarga(x.fin, locale) })}</span>
          <span>·</span>
          <span>{formato(tp.detalle.responsable, { nombre: x.responsable ? nombreDe(`alumno:${x.responsable}`) : tp.campos.sinResponsable })}</span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-slate-500">{tp.campos.avance}</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div className={`h-full rounded-full ${COLOR_ESTADO[estado].relleno}`} style={{ width: `${x.avance}%` }} />
          </div>
          <span className="font-semibold text-slate-800">{x.avance}%</span>
        </div>
        {x.descripcion && <p className="text-sm whitespace-pre-line text-slate-700">{x.descripcion}</p>}
        {x.anexos.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-slate-500">{tp.detalle.archivos}</p>
            <ul className="mt-1 flex flex-wrap gap-2">
              {x.anexos.map((a) => (
                <li key={a.ruta}>
                  <a href={`/api/archivos/${a.ruta}`} target="_blank" rel="noopener" download={a.nombre} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-1.5 text-sm text-slate-700 ring-1 ring-slate-200 hover:bg-tinta-50">
                    {ICONO_CLASE[a.clase]} <span className="max-w-[14rem] truncate">{a.nombre}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        {x.ligas.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-slate-500">{tp.detalle.ligas}</p>
            <ul className="mt-1 flex flex-wrap gap-2">
              {x.ligas.map((l) => (
                <li key={l.url}>
                  <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-tinta-50 px-3 py-1.5 text-sm font-medium text-tinta-700 ring-1 ring-tinta-100 hover:bg-tinta-100">
                    {ICONO_LIGA[l.servicio]} {l.titulo} <span className="text-xs font-normal text-tinta-500">· {tp.servicios[l.servicio]}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-xs text-slate-400">{formato(tp.detalle.creada, { nombre: nombreDe(`alumno:${x.creadaPor}`) })}</p>
        {puedeEditar && (
          <div className="flex gap-2">
            <Boton type="button" variante="secundario" onClick={onEditar}>
              ✏️ {tp.editar}
            </Boton>
            <Boton type="button" variante="fantasma" className="text-red-600 hover:bg-red-50" onClick={borrar} disabled={enviando}>
              🗑️ {tp.borrar}
            </Boton>
          </div>
        )}
      </div>

      <section className="border-t border-slate-100 bg-slate-50 px-5 py-4" aria-label={tp.chat.titulo}>
        <h3 className="text-sm font-semibold text-slate-800">💬 {tp.chat.titulo}</h3>
        {x.comentarios.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">{tp.chat.vacio}</p>
        ) : (
          <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
            {x.comentarios.map((c) => {
              const mio = esMio(c);
              return (
                <li key={c.id} className={`flex ${mio ? "justify-end" : "justify-start"}`}>
                  <div className={`group max-w-[85%] rounded-2xl px-3 py-2 text-sm shadow-sm ${mio ? "rounded-br-sm bg-tinta-600 text-white" : c.rol === "profesor" ? "rounded-bl-sm bg-amber-50 text-slate-800 ring-1 ring-amber-200" : "rounded-bl-sm bg-white text-slate-800 ring-1 ring-slate-200"}`}>
                    <p className={`text-[11px] font-semibold ${mio ? "text-tinta-100" : "text-slate-500"}`}>
                      {nombreDe(`${c.rol}:${c.autor}`)}
                      {c.rol === "profesor" && ` · ${tp.chat.profesor}`}
                    </p>
                    <p className="whitespace-pre-line">{c.texto}</p>
                    <p className={`mt-0.5 flex items-center justify-end gap-2 text-[10px] ${mio ? "text-tinta-100" : "text-slate-400"}`}>
                      {new Date(c.fecha).toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      {(mio || moderador) && (
                        <button
                          type="button"
                          aria-label={tp.chat.borrar}
                          title={tp.chat.borrar}
                          className="opacity-70 hover:opacity-100"
                          onClick={() => confirm(tp.chat.confirmarBorrar) && accion({ accion: "borrarComentario", comentario: c.id })}
                        >
                          🗑
                        </button>
                      )}
                    </p>
                  </div>
                </li>
              );
            })}
            <li ref={fin} aria-hidden />
          </ul>
        )}
        <div className="mt-3 flex items-end gap-2">
          <textarea
            rows={2}
            maxLength={MAX_COMENTARIO}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) comentar();
            }}
            placeholder={tp.chat.escribir}
            aria-label={tp.chat.escribir}
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <Boton type="button" onClick={comentar} disabled={enviando || !texto.trim()}>
            {enviando ? tp.chat.enviando : tp.chat.enviar}
          </Boton>
        </div>
        {error && <p className="mt-2 rounded-lg bg-error-suave p-2 text-sm text-error">{error}</p>}
      </section>
    </Ventana>
  );
}

function FormularioTarea({
  proyectoId,
  equipoId,
  tarea,
  integrantes,
  hoy,
  onCerrar,
}: {
  proyectoId: string;
  equipoId: string;
  tarea?: TareaPlanner;
  integrantes: Integrante[];
  hoy: string;
  onCerrar: () => void;
}) {
  const tp = useTextos().t.planner;
  const router = useRouter();
  const errorArchivos = useErrorArchivos();
  const [nombre, setNombre] = useState(tarea?.nombre ?? "");
  const [descripcion, setDescripcion] = useState(tarea?.descripcion ?? "");
  const [inicio, setInicio] = useState(tarea?.inicio ?? hoy);
  const [fin, setFin] = useState(tarea?.fin ?? hoy);
  const [responsable, setResponsable] = useState(tarea?.responsable ?? "");
  const [avance, setAvance] = useState(tarea?.avance ?? 0);
  const [ligas, setLigas] = useState<LigaPlanner[]>(tarea?.ligas ?? []);
  const [ligaUrl, setLigaUrl] = useState("");
  const [ligaTitulo, setLigaTitulo] = useState("");
  const [quitar, setQuitar] = useState<string[]>([]);
  const [archivos, setArchivos] = useState<File[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const quedan = (tarea?.anexos ?? []).filter((a) => !quitar.includes(a.ruta));

  function agregarLiga() {
    const l = limpiarLiga({ url: ligaUrl, titulo: ligaTitulo });
    if (!l) return setError(tp.errores.liga);
    setError("");
    if (!ligas.some((y) => y.url === l.url)) setLigas([...ligas, l].slice(0, MAX_LIGAS));
    setLigaUrl("");
    setLigaTitulo("");
  }

  async function guardar() {
    // Una liga escrita y no agregada también se guarda.
    let lista = ligas;
    if (ligaUrl.trim()) {
      const l = limpiarLiga({ url: ligaUrl, titulo: ligaTitulo });
      if (!l) return setError(tp.errores.liga);
      lista = [...ligas, l].slice(0, MAX_LIGAS);
    }
    if (!nombre.trim()) return setError(tp.errores.nombre);
    if (!inicio || !fin) return setError(tp.errores.fechas);
    if (fin < inicio) return setError(tp.errores.orden);
    if (quedan.length + archivos.length > MAX_ANEXOS_TAREA) return setError(formato(tp.errores.cantidad, { n: MAX_ANEXOS_TAREA }));
    const problema = archivos.length ? errorArchivos(archivos, MAX_ANEXOS_TAREA) : "";
    if (problema) return setError(problema);
    setEnviando(true);
    setError("");
    const datos = new FormData();
    datos.set("accion", "guardar");
    datos.set("equipo", equipoId);
    if (tarea) datos.set("tarea", tarea.id);
    datos.set("nombre", nombre);
    datos.set("descripcion", descripcion);
    datos.set("inicio", inicio);
    datos.set("fin", fin);
    datos.set("responsable", responsable);
    datos.set("avance", String(avance));
    datos.set("ligas", JSON.stringify(lista));
    datos.set("quitar", JSON.stringify(quitar));
    archivos.forEach((f) => datos.append("archivos", f));
    const e = await enviarPlanner(proyectoId, datos);
    setEnviando(false);
    if (e) return setError(e in tp.errores ? formato(tp.errores[e as keyof typeof tp.errores], { n: e === "maximo" ? MAX_TAREAS_EQUIPO : MAX_ANEXOS_TAREA }) : e);
    router.refresh();
    onCerrar();
  }

  return (
    <Ventana titulo={tarea ? tp.editarTitulo : tp.nuevaTitulo} onCerrar={onCerrar}>
      <div className="space-y-4 px-5 py-4">
        <label className="block text-sm font-medium text-slate-700">
          {tp.campos.nombre}
          <input className={campo} maxLength={MAX_NOMBRE} value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus />
          <span className="mt-1 block text-xs font-normal text-slate-500">{tp.campos.nombreAyuda}</span>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          {tp.campos.descripcion}
          <textarea className={campo} rows={3} maxLength={MAX_DESCRIPCION} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-sm font-medium text-slate-700">
            {tp.campos.inicio}
            <input
              type="date"
              className={campo}
              value={inicio}
              onChange={(e) => {
                setInicio(e.target.value);
                if (fin < e.target.value) setFin(e.target.value);
              }}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            {tp.campos.fin}
            <input type="date" className={campo} value={fin} min={inicio} onChange={(e) => setFin(e.target.value)} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            {tp.campos.responsable}
            <select className={campo} value={responsable} onChange={(e) => setResponsable(e.target.value)}>
              <option value="">{tp.campos.sinResponsable}</option>
              {integrantes.map((a) => (
                <option key={a.matricula} value={a.matricula}>
                  {a.nombre}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-sm font-medium text-slate-700">
          {tp.campos.avance}: <span className="font-semibold text-tinta-700">{avance}%</span>
          <input type="range" min={0} max={100} step={5} value={avance} onChange={(e) => setAvance(Number(e.target.value))} className="mt-2 w-full accent-tinta-600" />
        </label>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-slate-700">📎 {tp.campos.archivos}</legend>
          {quedan.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {quedan.map((a) => (
                <li key={a.ruta} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-1 text-sm ring-1 ring-slate-200">
                  {ICONO_CLASE[a.clase]} <span className="max-w-[12rem] truncate">{a.nombre}</span>
                  <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => setQuitar([...quitar, a.ruta])}>
                    {tp.campos.quitar}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <label className="block cursor-pointer rounded-xl border-2 border-dashed border-slate-300 p-3 text-center text-sm text-slate-500 hover:border-tinta-500 hover:bg-tinta-50">
            {archivos.length ? archivos.map((f) => f.name).join(", ") : tp.campos.elegir}
            <input type="file" multiple accept={ACEPTA_ARCHIVOS} className="sr-only" onChange={(e) => setArchivos(Array.from(e.target.files ?? []))} />
            <span className="mt-1 block text-xs text-slate-400">
              {formato(tp.campos.archivosAyuda, { n: MAX_ANEXOS_TAREA })} · {Math.round(MAX_BYTES_ARCHIVO / 1024 / 1024)} MB
            </span>
          </label>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-slate-700">☁️ {tp.campos.ligas}</legend>
          <p className="text-xs text-slate-500">{tp.campos.ligasAyuda}</p>
          {ligas.length > 0 && (
            <ul className="space-y-1">
              {ligas.map((l) => (
                <li key={l.url} className="flex items-center gap-2 rounded-lg bg-tinta-50 px-3 py-1.5 text-sm">
                  <span aria-hidden>{ICONO_LIGA[l.servicio]}</span>
                  <span className="font-medium text-tinta-800">{l.titulo}</span>
                  <span className="min-w-0 flex-1 truncate text-xs text-slate-500">{l.url}</span>
                  <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => setLigas(ligas.filter((y) => y.url !== l.url))}>
                    {tp.campos.quitar}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {ligas.length < MAX_LIGAS && (
            <div className="grid gap-2 sm:grid-cols-[1fr_12rem_auto]">
              <input type="url" inputMode="url" className={`${campo} mt-0`} placeholder={tp.campos.ligaUrl} value={ligaUrl} onChange={(e) => setLigaUrl(e.target.value)} aria-label={tp.campos.ligas} />
              <input className={`${campo} mt-0`} placeholder={tp.campos.ligaTitulo} maxLength={80} value={ligaTitulo} onChange={(e) => setLigaTitulo(e.target.value)} aria-label={tp.campos.ligaTitulo} />
              <Boton type="button" variante="secundario" onClick={agregarLiga} disabled={!ligaUrl.trim()}>
                ＋ {tp.campos.agregarLiga}
              </Boton>
            </div>
          )}
        </fieldset>

        {error && <p className="rounded-lg bg-error-suave p-2 text-sm text-error">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <Boton type="button" variante="secundario" onClick={onCerrar}>
            {tp.cancelar}
          </Boton>
          <Boton type="button" onClick={guardar} disabled={enviando}>
            {enviando ? tp.guardando : tp.guardar}
          </Boton>
        </div>
      </div>
    </Ventana>
  );
}

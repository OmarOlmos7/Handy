"use client";

// Tabla de planeación didáctica por unidad: temas, actividad propuesta, estrategias, periodo,
// recursos disponibles en el libro, cuántas actividades agregar y el botón para generarlas con IA.
// Al abrirla, la IA lee en fila las unidades que aún no ha leído en el libro.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MAX_PREGUNTAS_COMPRENSION, PREGUNTAS_COMPRENSION_INICIAL } from "@/lib/contenido";
import { borrarPlaneacion, guardarCeldaPlaneacion } from "@/app/acciones-planeacion";
import { formato } from "@/lib/i18n/idiomas";
import { TIPOS_RECURSO, leerCantidad, type ConteoTipos, type GrupoTema } from "@/lib/planeacion";
import type { FilaPlaneacion, TipoRecursoLibro } from "@/lib/tipos";
import { IconoIA } from "./nueva-planeacion";
import { useTextos } from "./proveedor-textos";
import { TextoAjustable } from "./texto-ajustable";
import { Boton } from "./ui";

export interface TemaTabla {
  nombre: string;
  subtemas: string[];
  /** Periodo ya escrito ("3 mar al 14 mar") y semanas. */
  periodo?: string;
  semanas?: number;
  /** Recursos del libro sin usar, por tipo. */
  libres: ConteoTipos;
  /** Máximo que se puede pedir por tipo (0 = no se puede) y si sería solo con IA. */
  maximos: Record<TipoRecursoLibro, { max: number; conIA: boolean }>;
}

export interface UnidadTabla {
  indice: number;
  nombre: string;
  periodo?: string;
  semanas?: number;
  paginas?: { desde: number; hasta: number };
  analizada: boolean;
  temas: TemaTabla[];
  filas: FilaPlaneacion[];
  /** Recursos del libro de toda la unidad por tipo (usados o no). */
  totales: ConteoTipos;
  /** Actividades ya dadas de alta, por tema y subtema (y las de toda la unidad). */
  generadas: { unidad: ActividadGenerada[]; temas: GrupoTema<ActividadGenerada>[] };
}

export interface ActividadGenerada {
  id: string;
  titulo: string;
  detalle: string;
}

function ListaGeneradas({ lista }: { lista: ActividadGenerada[] }) {
  return (
    <ul className="space-y-1">
      {lista.map((g) => (
        <li key={g.id} className="text-xs">
          <Link href={`/profesor/actividades/${g.id}/hoja`} className="font-medium text-tinta-700 hover:underline">
            {g.titulo}
          </Link>
          <span className="block text-[11px] text-slate-500">{g.detalle}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Tema con sus subtemas y, debajo de cada uno, sus actividades ya dadas de alta (las del tema en
 * general van bajo el nombre del tema).
 */
function TemaConActividades({ tema, grupo }: { tema: TemaTabla; grupo?: GrupoTema<ActividadGenerada> }) {
  const { t } = useTextos();
  const tp = t.planeacion;
  const general = grupo?.general ?? [];
  return (
    <div>
      <p className="font-medium text-slate-900">{tema.nombre}</p>
      {general.length > 0 && (
        <div className="mt-1 rounded bg-tinta-50/60 px-1.5 py-1">
          <p className="mb-0.5 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">{tp.tabla.generalTema}</p>
          <ListaGeneradas lista={general} />
        </div>
      )}
      {tema.subtemas.length > 0 && (
        <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-600">
          {tema.subtemas.map((s, k) => {
            const lista = grupo?.subtemas[k] ?? [];
            return (
              <li key={`${k}-${s}`}>
                {s}
                {lista.length > 0 && (
                  <div className="mt-0.5 mb-1 border-l-2 border-tinta-300 pl-1.5">
                    <ListaGeneradas lista={lista} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

type EstadoLectura = { tipo: "fila" } | { tipo: "leyendo" } | { tipo: "error"; mensaje: string };

export function TablaPlaneacion({ planId, grupoId, hayLibro, unidades }: { planId: string; grupoId: string; hayLibro: boolean; unidades: UnidadTabla[] }) {
  const router = useRouter();
  const { t } = useTextos();
  const tp = t.planeacion;
  const [lecturas, setLecturas] = useState<Record<number, EstadoLectura>>({});
  const iniciada = useRef(false);

  async function leerUnidad(i: number) {
    setLecturas((l) => ({ ...l, [i]: { tipo: "leyendo" } }));
    try {
      const r = await fetch(`/api/planeacion/${planId}/unidad`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ unidad: i }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? tp.errores.noSeLeyo);
      setLecturas((l) => {
        const resto = { ...l };
        delete resto[i];
        return resto;
      });
      router.refresh();
    } catch (e) {
      setLecturas((l) => ({ ...l, [i]: { tipo: "error", mensaje: e instanceof Error ? e.message : tp.errores.noSeLeyo } }));
    }
  }

  // Al abrir: las unidades sin leer se leen una tras otra (una petición a la vez).
  useEffect(() => {
    if (iniciada.current) return;
    iniciada.current = true;
    const pendientes = unidades.filter((u) => !u.analizada).map((u) => u.indice);
    if (pendientes.length === 0) return;
    setLecturas(Object.fromEntries(pendientes.map((i) => [i, { tipo: "fila" } as EstadoLectura])));
    (async () => {
      for (const i of pendientes) await leerUnidad(i);
    })();
    // Solo al montar la tabla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-8">
      <p className="text-sm text-slate-600">{tp.tabla.ayuda}</p>
      {!hayLibro && <p className="rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-900 ring-1 ring-amber-200">{tp.tabla.sinLibro}</p>}
      {unidades.map((u) => (
        <BloqueUnidad key={u.indice} planId={planId} grupoId={grupoId} unidad={u} lectura={lecturas[u.indice]} onLeer={() => leerUnidad(u.indice)} />
      ))}
    </div>
  );
}

function BloqueUnidad({ planId, grupoId, unidad: u, lectura, onLeer }: { planId: string; grupoId: string; unidad: UnidadTabla; lectura?: EstadoLectura; onLeer: () => void }) {
  const router = useRouter();
  const { t } = useTextos();
  const tp = t.planeacion;
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [progreso, setProgreso] = useState<{ i: number; n: number } | null>(null);
  const [errores, setErrores] = useState<string[]>([]);
  const [listo, setListo] = useState<number | null>(null);
  // Preguntas de comprensión de opción múltiple para las lecturas (0 = sin preguntas).
  const [preguntas, setPreguntas] = useState(0);
  const leyendo = lectura?.tipo === "leyendo" || lectura?.tipo === "fila";
  const clave = (tema: number, tipo: TipoRecursoLibro) => `${tema}|${tipo}`;
  const pedidos = u.temas.flatMap((tema, it) => TIPOS_RECURSO.flatMap((tipo) => Array.from({ length: leerCantidad(cantidades[clave(it, tipo)], tema.maximos[tipo].max) }, () => ({ tema: it, tipo }))));

  async function generar() {
    if (pedidos.length === 0) return;
    setErrores([]);
    setListo(null);
    let hechas = 0;
    const fallas: string[] = [];
    for (const [k, p] of pedidos.entries()) {
      setProgreso({ i: k + 1, n: pedidos.length });
      try {
        const r = await fetch(`/api/planeacion/${planId}/generar`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ unidad: u.indice, tema: p.tema, tipo: p.tipo, preguntas: p.tipo === "lectura" ? preguntas : 0 }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error ?? tp.errores.noSeLeyo);
        hechas += 1;
      } catch (e) {
        fallas.push(formato(tp.generar.error, { motivo: e instanceof Error ? e.message : tp.errores.noSeLeyo }));
      }
    }
    setProgreso(null);
    setErrores(fallas);
    setCantidades({});
    if (hechas) setListo(hechas);
    router.refresh();
  }

  const ocupado = Boolean(progreso) || leyendo;
  return (
    <section className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-300">
      {/* Franja de la unidad, como en el formato de planeación docente. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-[#2c4a74] px-4 py-3 text-white">
        <h2 className="text-base font-semibold">
          {/* "Unidad 1. Números…" ya trae su número: no se repite. */}
          {/^(unidad|unit|unité|unidade|einheit|bloque|módulo|modulo|parcial|\d)/i.test(u.nombre) ? u.nombre : `${formato(tp.unidad.titulo, { n: u.indice + 1 })} · ${u.nombre}`}
        </h2>
        {u.periodo && (
          <span className="text-sm text-blue-100">
            {u.periodo}
            {u.semanas ? ` · ${formato(tp.tabla.semanas, { n: u.semanas })}` : ""}
          </span>
        )}
        {u.paginas && <span className="text-xs text-blue-200">{formato(tp.tabla.paginas, u.paginas)}</span>}
        <span className="ml-auto">
          {lectura?.tipo === "leyendo" ? (
            <span className="animate-pulse text-sm">{tp.unidad.leyendo}</span>
          ) : lectura?.tipo === "fila" ? (
            <span className="text-sm text-blue-100">{tp.unidad.enFila}</span>
          ) : (
            <button type="button" disabled={ocupado} onClick={onLeer} className="rounded-lg bg-white/15 px-3 py-1 text-sm font-medium hover:bg-white/25 disabled:opacity-50">
              {u.analizada ? tp.unidad.releer : tp.unidad.leer}
            </button>
          )}
        </span>
      </div>
      {lectura?.tipo === "error" && (
        <p role="alert" className="bg-rose-50 px-4 py-2 text-sm text-rose-800">
          {lectura.mensaje}
        </p>
      )}
      {/* Lo que trae el libro en toda la unidad. */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-[#dde7f3] px-4 py-2 text-sm">
        <span className="font-semibold text-slate-800">{tp.unidad.resumen}:</span>
        {TIPOS_RECURSO.map((tipo) => (
          <span key={tipo} className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${u.totales[tipo] ? "bg-white text-slate-800 ring-slate-300" : "bg-transparent text-slate-500 ring-slate-300/60"}`}>
            {tp.tipos[tipo]}: {u.totales[tipo]}
          </span>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1360px] border-collapse text-sm">
          <thead>
            <tr className="bg-[#c5d6ec] text-left text-xs font-semibold text-slate-800">
              {[tp.tabla.unidad, tp.tabla.temas, tp.tabla.actividad, tp.tabla.ensenanza, tp.tabla.aprendizaje, tp.tabla.periodo, tp.tabla.disponibles, tp.tabla.agregar, tp.tabla.generar].map((h) => (
                <th key={h} scope="col" className="border border-slate-300 px-2 py-2 align-middle">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {u.temas.map((tema, it) => {
              const fila = u.filas.find((f) => f.tema === it);
              return (
                <tr key={it} className="align-top odd:bg-white even:bg-slate-50">
                  {it === 0 && (
                    <th scope="rowgroup" rowSpan={u.temas.length} className="w-36 border border-slate-300 px-2 py-2 text-left font-semibold text-slate-800">
                      {u.nombre}
                    </th>
                  )}
                  <td className="w-72 border border-slate-300 px-2 py-2">
                    {/* Cada actividad ya dada de alta va bajo su tema y su subtema. */}
                    <TemaConActividades tema={tema} grupo={u.generadas.temas[it]} />
                  </td>
                  {(["actividad", "ensenanza", "aprendizaje"] as const).map((campo) => (
                    <td key={campo} className="w-52 border border-slate-300 px-1 py-1">
                      {leyendo && !fila?.[campo] ? (
                        <span className="block animate-pulse px-1 py-1 text-xs text-slate-400">…</span>
                      ) : (
                        <Celda planId={planId} unidad={u.indice} tema={it} campo={campo} valor={fila?.[campo] ?? ""} />
                      )}
                    </td>
                  ))}
                  <td className="w-32 border border-slate-300 px-2 py-2 text-xs text-slate-700">
                    {tema.periodo ?? tp.tabla.sinPeriodo}
                    {tema.semanas ? <span className="block text-slate-500">{formato(tp.tabla.semanas, { n: tema.semanas })}</span> : null}
                  </td>
                  <td className="w-36 border border-slate-300 px-2 py-2 text-xs">
                    <ul className="space-y-0.5">
                      {TIPOS_RECURSO.filter((tipo) => tema.libres[tipo] > 0).map((tipo) => (
                        <li key={tipo} className="text-slate-700">
                          {tp.tiposCortos[tipo]}: <b>{tema.libres[tipo]}</b>
                        </li>
                      ))}
                      {TIPOS_RECURSO.every((tipo) => tema.libres[tipo] === 0) && <li className="text-slate-400">—</li>}
                    </ul>
                  </td>
                  <td className="min-w-[17rem] border border-slate-300 px-2 py-2">
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                      {TIPOS_RECURSO.filter((tipo) => tema.maximos[tipo].max > 0).map((tipo) => {
                        const m = tema.maximos[tipo];
                        return (
                          <label key={tipo} className="flex items-center gap-1 text-[11px] text-slate-700" title={formato(tp.tabla.maximo, { n: m.max })}>
                            <input
                              type="number"
                              min={0}
                              max={m.max}
                              inputMode="numeric"
                              disabled={ocupado}
                              value={cantidades[clave(it, tipo)] || ""}
                              placeholder="0"
                              onChange={(e) => setCantidades((c) => ({ ...c, [clave(it, tipo)]: leerCantidad(e.target.value, m.max) }))}
                              className="w-10 shrink-0 rounded border border-slate-300 px-1 py-0.5 text-right text-xs"
                            />
                            <span className="min-w-0 leading-tight">
                              {tp.tiposCortos[tipo]}
                              {m.conIA && <span className="block text-[10px] text-violet-700">{tp.tabla.conIA}</span>}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </td>
                  {it === 0 && (
                    <td rowSpan={u.temas.length} className="w-56 border border-slate-300 px-2 py-2">
                      <p className="text-xs text-slate-600">{tp.generar.elige}</p>
                      {pedidos.some((p) => p.tipo === "lectura") && (
                        <div className="mt-2 rounded-lg bg-emerald-50 p-2 text-xs text-slate-700 ring-1 ring-emerald-100">
                          <label className="flex items-start gap-1.5">
                            <input
                              type="checkbox"
                              checked={preguntas > 0}
                              onChange={(e) => setPreguntas(e.target.checked ? PREGUNTAS_COMPRENSION_INICIAL : 0)}
                              className="mt-0.5"
                            />
                            <span>{tp.generar.preguntas}</span>
                          </label>
                          {preguntas > 0 && (
                            <label className="mt-1 flex items-center gap-1.5 pl-5">
                              {tp.generar.cuantas}
                              <input
                                type="number"
                                min={1}
                                max={MAX_PREGUNTAS_COMPRENSION}
                                value={preguntas}
                                onChange={(e) => setPreguntas(Math.max(1, Math.min(MAX_PREGUNTAS_COMPRENSION, Math.round(Number(e.target.value)) || 1)))}
                                className="w-14 rounded border border-slate-300 px-1.5 py-0.5"
                              />
                            </label>
                          )}
                        </div>
                      )}
                      <Boton type="button" variante="verde" disabled={ocupado || pedidos.length === 0} onClick={generar} className="mt-2 w-full">
                        <IconoIA /> {progreso ? formato(tp.generar.generando, progreso) : tp.generar.boton}
                        {!progreso && pedidos.length > 0 ? ` (${pedidos.length})` : ""}
                      </Boton>
                      {listo !== null && (
                        <p className="mt-2 rounded bg-emerald-50 px-2 py-1 text-xs text-emerald-800">
                          {formato(tp.generar.listo, { n: listo, u: u.indice + 1 })}{" "}
                          <Link href={`/profesor/grupos/${grupoId}`} className="font-semibold underline">
                            {tp.generar.irCurso}
                          </Link>
                        </p>
                      )}
                      {errores.map((e, k) => (
                        <p key={k} role="alert" className="mt-1 text-xs text-rose-700">
                          {e}
                        </p>
                      ))}
                      {u.generadas.unidad.length > 0 && (
                        <div className="mt-3">
                          <p className="mb-1 text-xs font-semibold text-slate-700">{tp.generar.deUnidad}</p>
                          <ListaGeneradas lista={u.generadas.unidad} />
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Celda({ planId, unidad, tema, campo, valor }: { planId: string; unidad: number; tema: number; campo: "actividad" | "ensenanza" | "aprendizaje"; valor: string }) {
  const { t } = useTextos();
  const [texto, setTexto] = useState(valor);
  const [guardado, setGuardado] = useState(valor);
  const [aviso, setAviso] = useState<"" | "ok" | "error">("");
  // Si la IA vuelve a leer la unidad, el valor nuevo reemplaza al anterior.
  const [previo, setPrevio] = useState(valor);
  if (valor !== previo) {
    setPrevio(valor);
    setTexto(valor);
    setGuardado(valor);
  }
  async function guardar() {
    if (texto === guardado) return;
    const ok = await guardarCeldaPlaneacion(planId, unidad, tema, campo, texto).catch(() => false);
    setAviso(ok ? "ok" : "error");
    if (ok) setGuardado(texto);
  }
  return (
    <>
      <TextoAjustable
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setAviso("");
        }}
        onBlur={guardar}
        maxLength={campo === "actividad" ? 300 : 600}
        className={`w-full resize-none rounded border border-transparent bg-transparent px-1 py-1 text-xs leading-snug text-slate-800 hover:border-slate-300 focus:border-tinta-400 focus:bg-white focus:outline-none ${campo === "actividad" ? "font-semibold" : ""}`}
      />
      {aviso && <span className={`px-1 text-[10px] ${aviso === "ok" ? "text-emerald-700" : "text-rose-700"}`}>{aviso === "ok" ? t.planeacion.tabla.guardado : t.planeacion.tabla.noSeGuardo}</span>}
    </>
  );
}

/** Borra la planeación (pide confirmación). El curso, la asignatura y las actividades se quedan. */
export function BorrarPlaneacion({ id }: { id: string }) {
  const { t } = useTextos();
  return (
    <button
      type="button"
      onClick={() => {
        if (confirm(t.planeacion.lista.confirmarBorrar)) void borrarPlaneacion(id);
      }}
      className="text-sm text-rose-700 hover:underline"
    >
      {t.planeacion.lista.borrar}
    </button>
  );
}

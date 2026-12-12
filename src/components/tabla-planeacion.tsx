"use client";

// Tabla de planeación didáctica por unidad: temas, actividad propuesta, estrategias, periodo,
// recursos disponibles en el libro, cuántas actividades agregar y el botón para generarlas con IA.
// Al abrirla, la IA lee en fila las unidades que aún no ha leído en el libro.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { MAX_PREGUNTAS_COMPRENSION, PREGUNTAS_COMPRENSION_INICIAL } from "@/lib/contenido";
import { borrarPlaneacion, guardarCeldaPlaneacion, guardarFechaPlaneacion, restablecerFechasPlaneacion } from "@/app/acciones-planeacion";
import { formato } from "@/lib/i18n/idiomas";
import { TIPOS_RECURSO, calendarioPlaneacion, leerCantidad, semanasDe, type CalendarioUnidad, type ConteoTipos, type PuntoPlaneacion } from "@/lib/planeacion";
import type { FilaPlaneacion, TipoRecursoLibro } from "@/lib/tipos";
import { LineaTiempoPlaneacion, fechaCorta, nombreUnidad } from "./linea-planeacion";
import { IconoIA } from "./nueva-planeacion";
import { useTextos } from "./proveedor-textos";
import { TextoAjustable } from "./texto-ajustable";
import { Boton } from "./ui";

/** Renglón de la tabla: un subtema (o el tema completo si no tiene subtemas). */
export interface RenglonSubtema {
  /** Índice del subtema; -1 = el tema completo. */
  subtema: number;
  nombre: string;
  /** Recursos del libro sin usar del subtema, por tipo. */
  libres: ConteoTipos;
  /** Máximo que se puede pedir por tipo (0 = no se puede) y si sería solo con IA. */
  maximos: Record<TipoRecursoLibro, { max: number; conIA: boolean }>;
  /** Actividades ya dadas de alta en el subtema, en orden de fecha. */
  actividades: ActividadGenerada[];
}

export interface TemaTabla {
  nombre: string;
  subtemas: string[];
  /** Recursos del libro del tema en general (sin subtema) sin usar; sirven a cualquiera de sus subtemas. */
  generales: ConteoTipos;
  /** Actividades del tema en general (sin subtema reconocible). */
  general: ActividadGenerada[];
  renglones: RenglonSubtema[];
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
  /** Actividades de toda la unidad (sin tema reconocible). */
  generadas: ActividadGenerada[];
}

export interface ActividadGenerada {
  id: string;
  titulo: string;
  detalle: string;
  /** Fecha de la actividad (AAAA-MM-DD), la misma que se ve en el curso. */
  fecha: string;
  /** Ícono de su tipo. */
  icono: string;
}

function ListaGeneradas({ lista }: { lista: ActividadGenerada[] }) {
  const { locale } = useTextos();
  return (
    <ul className="space-y-1">
      {lista.map((g) => (
        <li key={g.id} className="flex gap-1 text-xs">
          <span aria-hidden>{g.icono}</span>
          <span className="min-w-0">
            <Link href={`/profesor/actividades/${g.id}/hoja`} className="font-medium text-tinta-700 hover:underline">
              {g.titulo}
            </Link>
            <span className="block text-[11px] text-slate-500">
              {fechaCorta(g.fecha, locale)} · {g.detalle}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Número del punto de la línea de tiempo ("1.3"), como insignia. */
function Numero({ punto }: { punto?: PuntoPlaneacion }) {
  if (!punto) return null;
  return <span className={`mr-1 inline-block rounded-full px-1.5 text-[10px] font-semibold tabular-nums ${punto.movido ? "bg-amber-100 text-amber-900" : "bg-tinta-100 text-tinta-800"}`}>{punto.numero}</span>;
}

/** Columna "Actividades" de un renglón: vacía hasta generar con IA. */
function ActividadesRenglon({ listas }: { listas: { titulo?: string; lista: ActividadGenerada[] }[] }) {
  const { t } = useTextos();
  const con = listas.filter((l) => l.lista.length > 0);
  if (con.length === 0) return <p className="text-[11px] text-slate-400 italic">{t.planeacion.tabla.sinActividades}</p>;
  return (
    <div className="space-y-1.5">
      {con.map((l, k) => (
        <div key={k}>
          {l.titulo && <p className="mb-0.5 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">{l.titulo}</p>}
          <ListaGeneradas lista={l.lista} />
        </div>
      ))}
    </div>
  );
}

/**
 * La línea de tiempo y la tabla juntas: al arrastrar un subtema en la línea, los periodos de la tabla
 * cambian al momento; al soltarlo se guarda (y las actividades de ese subtema toman la fecha nueva).
 */
export function PlaneacionInteractiva({
  planId,
  grupoId,
  hayLibro,
  unidades,
  inicio,
  fin,
  fechas: fechasGuardadas,
}: {
  planId: string;
  grupoId: string;
  hayLibro: boolean;
  unidades: UnidadTabla[];
  inicio?: string;
  fin?: string;
  fechas: Record<string, string>[];
}) {
  const { t } = useTextos();
  const [fechas, setFechas] = useState(fechasGuardadas);
  const [previas, setPrevias] = useState(fechasGuardadas);
  const [aviso, setAviso] = useState<"" | "guardando" | "ok" | "error">("");
  if (JSON.stringify(fechasGuardadas) !== JSON.stringify(previas)) {
    setPrevias(fechasGuardadas);
    setFechas(fechasGuardadas);
  }
  const calendario = useMemo(() => calendarioPlaneacion(unidades, inicio, fin, fechas), [unidades, inicio, fin, fechas]);

  function mover(iu: number, clave: string, fecha: string) {
    setFechas((f) => f.map((x, i) => (i === iu ? { ...x, [clave]: fecha } : x)));
  }
  async function soltar(iu: number, clave: string, fecha: string) {
    mover(iu, clave, fecha);
    setAviso("guardando");
    const quedo = await guardarFechaPlaneacion(planId, iu, clave, fecha).catch(() => null);
    if (quedo) mover(iu, clave, quedo);
    setAviso(quedo ? "ok" : "error");
  }
  async function restablecer() {
    if (!confirm(t.planeacion.linea.confirmarRestablecer)) return;
    setAviso("guardando");
    const ok = await restablecerFechasPlaneacion(planId).catch(() => false);
    if (ok) setFechas((f) => f.map(() => ({})));
    setAviso(ok ? "ok" : "error");
  }

  return (
    <>
      <LineaTiempoPlaneacion
        unidades={unidades.map((u) => nombreUnidad(u.nombre, u.indice, t.planeacion.unidad.titulo))}
        calendario={calendario}
        aviso={aviso}
        onMover={mover}
        onSoltar={soltar}
        onRestablecer={calendario.some((c) => c.puntos.some((p) => p.movido)) ? restablecer : undefined}
      />
      <TablaPlaneacion planId={planId} grupoId={grupoId} hayLibro={hayLibro} unidades={unidades} calendario={calendario} />
    </>
  );
}

type EstadoLectura = { tipo: "fila" } | { tipo: "leyendo" } | { tipo: "error"; mensaje: string };

export function TablaPlaneacion({ planId, grupoId, hayLibro, unidades, calendario }: { planId: string; grupoId: string; hayLibro: boolean; unidades: UnidadTabla[]; calendario: CalendarioUnidad[] }) {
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
        <BloqueUnidad key={u.indice} planId={planId} grupoId={grupoId} unidad={u} calendario={calendario[u.indice]} lectura={lecturas[u.indice]} onLeer={() => leerUnidad(u.indice)} />
      ))}
    </div>
  );
}

function BloqueUnidad({ planId, grupoId, unidad: u, calendario, lectura, onLeer }: { planId: string; grupoId: string; unidad: UnidadTabla; calendario?: CalendarioUnidad; lectura?: EstadoLectura; onLeer: () => void }) {
  const router = useRouter();
  const { t, locale } = useTextos();
  const tp = t.planeacion;
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [progreso, setProgreso] = useState<{ i: number; n: number } | null>(null);
  const [errores, setErrores] = useState<string[]>([]);
  const [listo, setListo] = useState<number | null>(null);
  // Preguntas de comprensión de opción múltiple para las lecturas (0 = sin preguntas).
  const [preguntas, setPreguntas] = useState(0);
  const leyendo = lectura?.tipo === "leyendo" || lectura?.tipo === "fila";
  const clave = (tema: number, subtema: number, tipo: TipoRecursoLibro) => `${tema}|${subtema}|${tipo}`;
  // Lo que se pide, renglón por renglón (subtema por subtema).
  const pedidos = u.temas.flatMap((tema, it) =>
    tema.renglones.flatMap((r) =>
      TIPOS_RECURSO.flatMap((tipo) => Array.from({ length: leerCantidad(cantidades[clave(it, r.subtema, tipo)], r.maximos[tipo].max) }, () => ({ tema: it, subtema: r.subtema, tipo }))),
    ),
  );
  const totalRenglones = u.temas.reduce((n, tema) => n + tema.renglones.length, 0);

  async function generar() {
    if (pedidos.length === 0) return;
    setErrores([]);
    setListo(null);
    let hechas = 0;
    const fallas: string[] = [];
    for (const [k, p] of pedidos.entries()) {
      setProgreso({ i: k + 1, n: pedidos.length });
      try {
        const r = await fetch(`/api/planeacion/${planId}/generar`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ unidad: u.indice, tema: p.tema, subtema: p.subtema, tipo: p.tipo, preguntas: p.tipo === "lectura" ? preguntas : 0 }),
        });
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
  const borde = "border border-slate-300";
  return (
    <section className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-300">
      {/* Franja de la unidad, como en el formato de planeación docente. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-[#2c4a74] px-4 py-3 text-white">
        <h2 className="text-base font-semibold">{nombreUnidad(u.nombre, u.indice, tp.unidad.titulo)}</h2>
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
        <table className="w-full min-w-[1480px] border-collapse text-sm">
          <thead>
            <tr className="bg-[#c5d6ec] text-left text-xs font-semibold text-slate-800">
              {[tp.tabla.unidad, tp.tabla.tema, tp.tabla.nombreActividades, tp.tabla.ensenanza, tp.tabla.aprendizaje, tp.tabla.periodo, tp.tabla.disponibles, tp.tabla.agregar, tp.tabla.actividades, tp.tabla.generar].map((h) => (
                <th key={h} scope="col" className={`${borde} px-2 py-2 align-middle`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {u.temas.flatMap((tema, it) => {
              const fila = u.filas.find((f) => f.tema === it);
              const n = tema.renglones.length;
              const periodoTema = calendario?.temas[it];
              const hayGenerales = TIPOS_RECURSO.some((tipo) => tema.generales[tipo] > 0);
              return tema.renglones.map((r, k) => {
                const punto = calendario?.puntos.find((p) => p.tema === it && p.subtema === r.subtema);
                const primero = k === 0;
                return (
                  <tr key={`${it}-${r.subtema}`} className={`align-top ${it % 2 ? "bg-slate-50" : "bg-white"}`}>
                    {it === 0 && primero && (
                      <th scope="rowgroup" rowSpan={totalRenglones} className={`w-32 ${borde} px-2 py-2 text-left font-semibold text-slate-800`}>
                        {u.nombre}
                      </th>
                    )}
                    {primero && (
                      <td rowSpan={n} className={`w-56 ${borde} px-2 py-2`}>
                        {/* Solo el tema, con su periodo y la actividad que propuso la IA (editable). */}
                        <p className="font-semibold text-slate-900">{tema.nombre}</p>
                        {periodoTema && (
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {formato(tp.tabla.del, { desde: fechaCorta(periodoTema.desde, locale), hasta: fechaCorta(periodoTema.hasta, locale) })} · {formato(tp.tabla.semanas, { n: semanasDe(periodoTema) })}
                          </p>
                        )}
                        <p className="mt-2 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">{tp.tabla.actividad}</p>
                        {leyendo && !fila?.actividad ? (
                          <span className="block animate-pulse px-1 py-1 text-xs text-slate-400">…</span>
                        ) : (
                          <Celda planId={planId} unidad={u.indice} tema={it} campo="actividad" valor={fila?.actividad ?? ""} />
                        )}
                      </td>
                    )}
                    <td className={`w-60 ${borde} px-2 py-2 text-xs text-slate-700`}>
                      {/* Un renglón por subtema, con su número de la línea de tiempo. */}
                      <span className="flex items-start">
                        <Numero punto={punto} />
                        <span className={r.subtema < 0 ? "font-medium" : ""}>{r.nombre}</span>
                      </span>
                    </td>
                    {primero &&
                      (["ensenanza", "aprendizaje"] as const).map((campo) => (
                        <td key={campo} rowSpan={n} className={`w-52 ${borde} px-1 py-1`}>
                          {leyendo && !fila?.[campo] ? (
                            <span className="block animate-pulse px-1 py-1 text-xs text-slate-400">…</span>
                          ) : (
                            <Celda planId={planId} unidad={u.indice} tema={it} campo={campo} valor={fila?.[campo] ?? ""} />
                          )}
                        </td>
                      ))}
                    <td className={`w-32 ${borde} px-2 py-2 text-xs whitespace-nowrap text-slate-700`}>
                      {/* Cambia al mover el subtema en la línea de tiempo. */}
                      {punto ? (
                        <span className={punto.movido ? "font-medium text-amber-800" : ""}>
                          {fechaCorta(punto.desde, locale)}
                          {punto.hasta !== punto.desde ? ` – ${fechaCorta(punto.hasta, locale)}` : ""}
                        </span>
                      ) : (
                        tp.tabla.sinPeriodo
                      )}
                    </td>
                    <td className={`w-32 ${borde} px-2 py-2 text-xs`}>
                      <ul className="space-y-0.5">
                        {TIPOS_RECURSO.filter((tipo) => r.libres[tipo] > 0).map((tipo) => (
                          <li key={tipo} className="text-slate-700">
                            {tp.tiposCortos[tipo]}: <b>{r.libres[tipo]}</b>
                          </li>
                        ))}
                        {TIPOS_RECURSO.every((tipo) => r.libres[tipo] === 0) && <li className="text-slate-400">—</li>}
                      </ul>
                      {/* Los del tema en general sirven a cualquiera de sus subtemas. */}
                      {primero && hayGenerales && (
                        <p className="mt-1 border-t border-slate-200 pt-1 text-[10px] text-slate-500">
                          {tp.tabla.delTema}:{" "}
                          {TIPOS_RECURSO.filter((tipo) => tema.generales[tipo] > 0)
                            .map((tipo) => `${tp.tiposCortos[tipo]} ${tema.generales[tipo]}`)
                            .join(" · ")}
                        </p>
                      )}
                    </td>
                    <td className={`w-40 ${borde} px-2 py-2`}>
                      {/* Una sola columna para ahorrar espacio a lo ancho (pedido de Omar). */}
                      <div className="flex flex-col gap-1">
                        {TIPOS_RECURSO.filter((tipo) => r.maximos[tipo].max > 0).map((tipo) => {
                          const m = r.maximos[tipo];
                          const c = clave(it, r.subtema, tipo);
                          return (
                            <label key={tipo} className="flex items-center gap-1 text-[11px] text-slate-700" title={formato(tp.tabla.maximo, { n: m.max })}>
                              <input
                                type="number"
                                min={0}
                                max={m.max}
                                inputMode="numeric"
                                disabled={ocupado}
                                value={cantidades[c] || ""}
                                placeholder="0"
                                onChange={(e) => setCantidades((x) => ({ ...x, [c]: leerCantidad(e.target.value, m.max) }))}
                                className="w-10 shrink-0 rounded border border-slate-300 px-1 py-0.5 text-right text-xs"
                              />
                              <span className="min-w-0 leading-tight whitespace-nowrap">
                                {tp.tiposCortos[tipo]}
                                {m.conIA && <span className="ml-1 text-[10px] text-violet-700">{tp.tabla.conIA}</span>}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </td>
                    <td className={`w-64 ${borde} px-2 py-2`}>
                      <ActividadesRenglon
                        listas={[
                          ...(it === 0 && primero ? [{ titulo: tp.generar.deUnidad, lista: u.generadas }] : []),
                          ...(primero ? [{ titulo: tp.tabla.generalTema, lista: tema.general }] : []),
                          { lista: r.actividades },
                        ]}
                      />
                    </td>
                    {it === 0 && primero && (
                      <td rowSpan={totalRenglones} className={`w-52 ${borde} px-2 py-2`}>
                        <div className="sticky top-2">
                          <p className="text-xs text-slate-600">{tp.generar.elige}</p>
                          {pedidos.some((p) => p.tipo === "lectura") && (
                            <div className="mt-2 rounded-lg bg-emerald-50 p-2 text-xs text-slate-700 ring-1 ring-emerald-100">
                              <label className="flex items-start gap-1.5">
                                <input type="checkbox" checked={preguntas > 0} onChange={(e) => setPreguntas(e.target.checked ? PREGUNTAS_COMPRENSION_INICIAL : 0)} className="mt-0.5" />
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
                          {errores.map((e, k2) => (
                            <p key={k2} role="alert" className="mt-1 text-xs text-rose-700">
                              {e}
                            </p>
                          ))}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              });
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

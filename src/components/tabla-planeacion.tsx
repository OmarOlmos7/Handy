"use client";

// Tabla de planeación didáctica por unidad: temas y subtemas, estrategias, periodo, actividades del
// libro de texto (se eligen una por una en una ventana), actividades con IA por tipo del catálogo
// (cada tipo con sus opciones) y las actividades ya generadas. Al abrirla, la IA lee en fila las
// unidades que aún no ha leído en el libro.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { MAX_PREGUNTAS_COMPRENSION, PREGUNTAS_COMPRENSION_INICIAL } from "@/lib/contenido";
import { aplicarInstruccionesPlaneacion, borrarPlaneacion, guardarCatalogoPlaneacion, guardarCeldaPlaneacion, guardarFechaPlaneacion, quitarPedidosUnidad, restablecerFechasPlaneacion } from "@/app/acciones-planeacion";
import { MAX_IA_POR_TIPO, OPCIONES_TIPO, VALORES, opcionesIniciales, type OpcionesIA, type TipoCatalogo } from "@/lib/catalogo-planeacion";
import { formato } from "@/lib/i18n/idiomas";
import { TIPOS_RECURSO, calendarioPlaneacion, leerCantidad, type CalendarioUnidad, type ConteoTipos, type PuntoPlaneacion } from "@/lib/planeacion";
import type { FilaPlaneacion, Planeacion, TipoRecursoLibro } from "@/lib/tipos";

/** Lo que pidieron las instrucciones del numeral 5 para un renglón y tipo (cantidades ya puestas en la tabla). */
export type PedidoTabla = NonNullable<Planeacion["pedidosInstrucciones"]>[number];
import { LineaTiempoPlaneacion, fechaCorta, nombreUnidad } from "./linea-planeacion";
import { CasillasCatalogo, IconoIA } from "./nueva-planeacion";
import { useTextos } from "./proveedor-textos";
import { TextoAjustable } from "./texto-ajustable";
import { Boton } from "./ui";

/** Actividad del libro de texto que sirve a un renglón (para elegirla en la ventana). */
export interface RecursoFila {
  id: string;
  tipo: TipoRecursoLibro;
  titulo: string;
  desde: number;
  hasta: number;
  descripcion: string;
  /** Ya se dio de alta (no se puede volver a elegir). */
  usada: boolean;
}

/** Renglón de la tabla: un subtema (o el tema completo si no tiene subtemas). */
export interface RenglonSubtema {
  /** Índice del subtema; -1 = el tema completo. */
  subtema: number;
  nombre: string;
  /** Actividades del libro del subtema y del tema en general. */
  recursos: RecursoFila[];
  /** Actividades ya dadas de alta en el subtema, en orden de fecha. */
  actividades: ActividadGenerada[];
  /** Actividades del subtema creadas con Crear actividad (no salieron de la planeación). */
  asignadas: ActividadGenerada[];
}

export interface TemaTabla {
  nombre: string;
  subtemas: string[];
  /** Recursos del libro del tema en general (sin subtema) sin usar; sirven a cualquiera de sus subtemas. */
  generales: ConteoTipos;
  /** Actividades del tema en general (sin subtema reconocible). */
  general: ActividadGenerada[];
  /** Asignadas con Crear actividad al tema en general. */
  asignadasGeneral: ActividadGenerada[];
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
  /** Asignadas con Crear actividad a la unidad sin tema reconocible. */
  asignadas: ActividadGenerada[];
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
  return <span className={`mr-1 inline-block shrink-0 rounded-full px-1.5 text-[10px] font-semibold tabular-nums ${punto.movido ? "bg-amber-100 text-amber-900" : "bg-tinta-100 text-tinta-800"}`}>{punto.numero}</span>;
}

/** Columna de actividades generadas de un renglón: vacía hasta generar con IA. */
function ActividadesRenglon({ listas, vacio }: { listas: { titulo?: string; lista: ActividadGenerada[] }[]; vacio?: string }) {
  const { t } = useTextos();
  const con = listas.filter((l) => l.lista.length > 0);
  if (con.length === 0) return <p className="text-[11px] text-slate-400 italic">{vacio ?? t.planeacion.tabla.sinActividades}</p>;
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

/** Ícono de lista (abre la ventana para elegir u opciones). */
function IconoLista() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M9 6h11M9 12h11M9 18h11" />
      <circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

function BotonLista({ etiqueta, onClick, activo, disabled }: { etiqueta: string; onClick: () => void; activo?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={etiqueta}
      aria-label={etiqueta}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded ring-1 transition disabled:opacity-40 ${activo ? "bg-tinta-600 text-white ring-tinta-600" : "bg-white text-tinta-700 ring-slate-300 hover:bg-tinta-50"}`}
    >
      <IconoLista />
    </button>
  );
}

/** Ventana emergente sencilla (Esc o el fondo la cierran). */
function Ventana({ titulo, subtitulo, onCerrar, children, pie }: { titulo: string; subtitulo?: string; onCerrar: () => void; children: ReactNode; pie?: ReactNode }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCerrar]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" role="dialog" aria-modal="true" aria-label={titulo} onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
        <div className="flex items-start gap-3 border-b border-slate-200 px-5 py-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-slate-900">{titulo}</h3>
            {subtitulo && <p className="mt-0.5 text-xs text-slate-500">{subtitulo}</p>}
          </div>
          <button type="button" onClick={onCerrar} aria-label="✕" className="rounded px-2 text-lg leading-none text-slate-500 hover:bg-slate-100">
            ×
          </button>
        </div>
        <div className="max-h-[65vh] overflow-y-auto px-5 py-4">{children}</div>
        {pie && <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">{pie}</div>}
      </div>
    </div>
  );
}

/**
 * La línea de tiempo, el catálogo y la tabla juntos: al arrastrar un subtema en la línea, los periodos
 * de la tabla cambian al momento; al soltarlo se guarda (y las actividades de ese subtema toman la
 * fecha nueva). Al cambiar el catálogo, la columna "Actividades IA" se actualiza.
 */
export function PlaneacionInteractiva({
  planId,
  grupoId,
  hayLibro,
  catalogo: catalogoGuardado,
  unidades,
  inicio,
  fin,
  fechas: fechasGuardadas,
  pedidos = [],
}: {
  planId: string;
  grupoId: string;
  hayLibro: boolean;
  catalogo: TipoCatalogo[];
  unidades: UnidadTabla[];
  inicio?: string;
  fin?: string;
  fechas: Record<string, string>[];
  /** Lo que pidieron las instrucciones del numeral 5, por renglón y tipo. */
  pedidos?: PedidoTabla[];
}) {
  const { t } = useTextos();
  const [fechas, setFechas] = useState(fechasGuardadas);
  const [previas, setPrevias] = useState(fechasGuardadas);
  const [aviso, setAviso] = useState<"" | "guardando" | "ok" | "error">("");
  const [catalogo, setCatalogo] = useState(catalogoGuardado);
  const [avisoCatalogo, setAvisoCatalogo] = useState<"" | "ok" | "error">("");
  // Al aplicar las instrucciones el catálogo puede crecer: se toma el guardado nuevo.
  const [catalogoPrevio, setCatalogoPrevio] = useState(catalogoGuardado);
  if (catalogoGuardado.join() !== catalogoPrevio.join()) {
    setCatalogoPrevio(catalogoGuardado);
    setCatalogo(catalogoGuardado);
  }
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
  async function cambiarCatalogo(v: TipoCatalogo[]) {
    setCatalogo(v);
    setAvisoCatalogo("");
    const ok = await guardarCatalogoPlaneacion(planId, v).catch(() => false);
    setAvisoCatalogo(ok ? "ok" : "error");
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
      {/* Catálogo de tipos de actividad (sección 4 de Nueva planeación): se puede cambiar aquí. */}
      <details className="mb-6 rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200">
        <summary className="cursor-pointer text-sm font-semibold text-slate-800">
          {t.planeacion.catalogo.titulo}
          <span className="ml-2 font-normal text-slate-500">({catalogo.map((c) => t.planeacion.catalogo.tipos[c]).join(", ") || "—"})</span>
        </summary>
        <p className="mt-2 mb-2 text-xs text-slate-600">{t.planeacion.catalogo.ayuda}</p>
        <CasillasCatalogo valor={catalogo} onCambio={cambiarCatalogo} />
        {avisoCatalogo && <p className={`mt-1 text-xs ${avisoCatalogo === "ok" ? "text-emerald-700" : "text-rose-700"}`}>{avisoCatalogo === "ok" ? t.planeacion.catalogo.guardado : t.planeacion.catalogo.noSeGuardo}</p>}
      </details>
      <TablaPlaneacion planId={planId} grupoId={grupoId} hayLibro={hayLibro} catalogo={catalogo} unidades={unidades} calendario={calendario} pedidos={pedidos} />
    </>
  );
}

type EstadoLectura = { tipo: "fila" } | { tipo: "leyendo" } | { tipo: "error"; mensaje: string };

export function TablaPlaneacion({
  planId,
  grupoId,
  hayLibro,
  catalogo,
  unidades,
  calendario,
  pedidos = [],
}: {
  planId: string;
  grupoId: string;
  hayLibro: boolean;
  catalogo: TipoCatalogo[];
  unidades: UnidadTabla[];
  calendario: CalendarioUnidad[];
  pedidos?: PedidoTabla[];
}) {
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
        <BloqueUnidad
          key={u.indice}
          planId={planId}
          grupoId={grupoId}
          catalogo={catalogo}
          unidad={u}
          calendario={calendario[u.indice]}
          lectura={lecturas[u.indice]}
          onLeer={() => leerUnidad(u.indice)}
          pedidos={pedidos.filter((p) => p.unidad === u.indice)}
        />
      ))}
    </div>
  );
}

/** Lo que se pide al generar: una actividad del libro elegida o una con IA de un tipo del catálogo. */
type Pedido = { tema: number; subtema: number; recursoId: string; tipoLibro: TipoRecursoLibro } | { tema: number; subtema: number; catalogo: TipoCatalogo; opciones: OpcionesIA };

function BloqueUnidad({
  planId,
  grupoId,
  catalogo,
  unidad: u,
  calendario,
  lectura,
  onLeer,
  pedidos: pedidosTexto,
}: {
  planId: string;
  grupoId: string;
  catalogo: TipoCatalogo[];
  unidad: UnidadTabla;
  calendario?: CalendarioUnidad;
  lectura?: EstadoLectura;
  onLeer: () => void;
  /** Los de esta unidad que pidieron las instrucciones del numeral 5. */
  pedidos: PedidoTabla[];
}) {
  const router = useRouter();
  const { t, locale } = useTextos();
  const tp = t.planeacion;
  // Actividades del libro elegidas en la ventana: id → renglón donde quedarán.
  const [elegidos, setElegidos] = useState<Record<string, { tema: number; subtema: number; tipo: TipoRecursoLibro }>>({});
  // Actividades con IA: cuántas por renglón y tipo, y las opciones de cada una.
  // Lo que pidieron las instrucciones del numeral 5 llega ya escrito (el profesor lo revisa y genera).
  const [cantidades, setCantidades] = useState<Record<string, number>>(() => Object.fromEntries(pedidosTexto.map((p) => [`${p.tema}|${p.subtema}|${p.tipo}`, p.cantidad])));
  const [opciones, setOpciones] = useState<Record<string, OpcionesIA>>(() => Object.fromEntries(pedidosTexto.map((p) => [`${p.tema}|${p.subtema}|${p.tipo}`, p.opciones as OpcionesIA])));
  // Al aplicar instrucciones nuevas, el bloque toma sus cantidades (al quitarlas tras generar, no cambia nada).
  const [pedidosPrevios, setPedidosPrevios] = useState(pedidosTexto);
  if (JSON.stringify(pedidosTexto) !== JSON.stringify(pedidosPrevios)) {
    setPedidosPrevios(pedidosTexto);
    if (pedidosTexto.length) {
      setCantidades(Object.fromEntries(pedidosTexto.map((p) => [`${p.tema}|${p.subtema}|${p.tipo}`, p.cantidad])));
      setOpciones(Object.fromEntries(pedidosTexto.map((p) => [`${p.tema}|${p.subtema}|${p.tipo}`, p.opciones as OpcionesIA])));
    }
  }
  const deInstrucciones = new Set(pedidosTexto.map((p) => `${p.tema}|${p.subtema}|${p.tipo}`));
  // Últimas opciones usadas por tipo: son las iniciales en los demás renglones.
  const [ultimas, setUltimas] = useState<Partial<Record<TipoCatalogo, OpcionesIA>>>({});
  const [ventanaLibro, setVentanaLibro] = useState<{ tema: number; renglon: RenglonSubtema } | null>(null);
  const [ventanaIA, setVentanaIA] = useState<{ clave: string; tipo: TipoCatalogo; nombre: string } | null>(null);
  const [progreso, setProgreso] = useState<{ i: number; n: number } | null>(null);
  const [errores, setErrores] = useState<string[]>([]);
  const [listo, setListo] = useState<number | null>(null);
  // Preguntas de comprensión de opción múltiple para las lecturas del libro (0 = sin preguntas).
  const [preguntas, setPreguntas] = useState(0);
  const leyendo = lectura?.tipo === "leyendo" || lectura?.tipo === "fila";
  const clave = (tema: number, subtema: number, tipo: TipoCatalogo) => `${tema}|${subtema}|${tipo}`;
  const opcionesDe = (c: string, tipo: TipoCatalogo) => opciones[c] ?? ultimas[tipo] ?? opcionesIniciales(tipo);

  const pedidos: Pedido[] = [
    ...Object.entries(elegidos).map(([recursoId, e]) => ({ tema: e.tema, subtema: e.subtema, recursoId, tipoLibro: e.tipo })),
    ...u.temas.flatMap((tema, it) =>
      tema.renglones.flatMap((r) =>
        catalogo.flatMap((tipo) => {
          const c = clave(it, r.subtema, tipo);
          return Array.from({ length: leerCantidad(cantidades[c], MAX_IA_POR_TIPO) }, () => ({ tema: it, subtema: r.subtema, catalogo: tipo, opciones: opcionesDe(c, tipo) }));
        }),
      ),
    ),
  ];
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
        const cuerpo =
          "recursoId" in p
            ? { unidad: u.indice, tema: p.tema, subtema: p.subtema, recursoId: p.recursoId, preguntas: p.tipoLibro === "lectura" ? preguntas : 0 }
            : { unidad: u.indice, tema: p.tema, subtema: p.subtema, catalogo: p.catalogo, opciones: p.opciones };
        const r = await fetch(`/api/planeacion/${planId}/generar`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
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
    setElegidos({});
    // Lo que pedían las instrucciones ya se generó: no vuelve a aparecer al abrir la planeación.
    if (pedidosTexto.length) await quitarPedidosUnidad(planId, u.indice).catch(() => false);
    if (hechas) setListo(hechas);
    router.refresh();
  }

  const ocupado = Boolean(progreso) || leyendo;
  const panelGenerar = (
    <div className="mt-2 font-normal">
                          {deInstrucciones.size > 0 && !progreso && (
                            <p className="mb-2 rounded bg-amber-50 px-2 py-1 text-[11px] text-amber-900 ring-1 ring-amber-200">
                              {formato(tp.generar.instAviso, { n: pedidosTexto.reduce((n, p) => n + p.cantidad, 0) })}
                            </p>
                          )}
                          {pedidos.some((p) => "recursoId" in p && p.tipoLibro === "lectura") && (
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
                          <Boton type="button" variante="verde" disabled={ocupado || pedidos.length === 0} onClick={generar} title={tp.generar.elige} className="mt-2 w-full">
                            <IconoIA /> {progreso ? formato(tp.generar.generando, progreso) : tp.generar.botonCorto}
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
  );
  const borde = "border border-slate-300";
  const encabezados = [tp.tabla.unidad, tp.tabla.tema, tp.tabla.ensenanza, tp.tabla.aprendizaje, tp.tabla.periodo, tp.tabla.libroTexto, tp.tabla.actividadesIA, tp.tabla.generadas, tp.tabla.asignadas];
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
        <table className="w-full min-w-[1400px] border-collapse text-sm">
          <thead>
            <tr className="bg-[#c5d6ec] text-left text-xs font-semibold text-slate-800">
              {encabezados.map((h) => (
                <th key={h} scope="col" className={`${borde} px-2 py-2 ${h === tp.tabla.generadas ? "w-64 align-top" : "align-middle"}`}>
                  {h}
                  {/* El botón para generar va debajo del título de "Actividades IA generadas" (pedido de Omar). */}
                  {h === tp.tabla.generadas && panelGenerar}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {u.temas.flatMap((tema, it) => {
              const fila = u.filas.find((f) => f.tema === it);
              const n = tema.renglones.length;
              return tema.renglones.map((r, k) => {
                const punto = calendario?.puntos.find((p) => p.tema === it && p.subtema === r.subtema);
                const primero = k === 0;
                const libres = r.recursos.filter((x) => !x.usada);
                const elegidasAqui = r.recursos.filter((x) => elegidos[x.id]?.tema === it && elegidos[x.id]?.subtema === r.subtema).length;
                return (
                  <tr key={`${it}-${r.subtema}`} className={`align-top ${it % 2 ? "bg-slate-50" : "bg-white"}`}>
                    {it === 0 && primero && (
                      <th scope="rowgroup" rowSpan={totalRenglones} className={`w-32 ${borde} px-2 py-2 text-left font-semibold text-slate-800`}>
                        {u.nombre}
                      </th>
                    )}
                    <td className={`w-64 ${borde} px-2 py-2`}>
                      {/* Tema y subtema en una sola columna (sin repetir nombres ni fechas: el periodo va en su columna). */}
                      {primero && tema.subtemas.length > 0 && <p className="mb-1 font-semibold text-slate-900">{tema.nombre}</p>}
                      <p className={`flex items-start text-xs ${r.subtema < 0 ? "font-semibold text-slate-900" : "text-slate-700"}`}>
                        <Numero punto={punto} />
                        <span>{r.nombre}</span>
                      </p>
                      {primero && (leyendo || fila?.actividad) && (
                        <div className="mt-1.5 border-t border-dashed border-slate-200 pt-1">
                          <p className="text-[10px] text-slate-500">{tp.tabla.propuesta}</p>
                          {leyendo && !fila?.actividad ? (
                            <span className="block animate-pulse px-1 py-1 text-xs text-slate-400">…</span>
                          ) : (
                            <Celda planId={planId} unidad={u.indice} tema={it} campo="actividad" valor={fila?.actividad ?? ""} />
                          )}
                        </div>
                      )}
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
                    <td className={`w-28 ${borde} px-2 py-2 text-xs whitespace-nowrap text-slate-700`}>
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
                    <td className={`w-40 ${borde} px-2 py-2 text-xs`}>
                      {/* Numeralia del libro y, con el ícono de lista, la ventana para elegir cuáles se incluyen. */}
                      <div className="flex items-start gap-2">
                        <ul className="min-w-0 flex-1 space-y-0.5">
                          {TIPOS_RECURSO.filter((tipo) => libres.some((x) => x.tipo === tipo)).map((tipo) => (
                            <li key={tipo} className="text-slate-700">
                              {tp.tiposCortos[tipo]}: <b>{libres.filter((x) => x.tipo === tipo).length}</b>
                            </li>
                          ))}
                          {libres.length === 0 && <li className="text-slate-400">—</li>}
                        </ul>
                        {r.recursos.length > 0 && (
                          <BotonLista etiqueta={tp.tabla.elegirLibro} activo={elegidasAqui > 0} disabled={ocupado} onClick={() => setVentanaLibro({ tema: it, renglon: r })} />
                        )}
                      </div>
                      {elegidasAqui > 0 && <p className="mt-1 text-[11px] font-medium text-tinta-700">{formato(tp.tabla.elegidas, { n: elegidasAqui })}</p>}
                    </td>
                    <td className={`w-48 ${borde} px-2 py-2`}>
                      {/* Un renglón por tipo del catálogo: cuántas y sus opciones. */}
                      {catalogo.length === 0 ? (
                        <p className="text-[11px] text-slate-400 italic">{tp.catalogo.vacio}</p>
                      ) : (
                        <div className="flex flex-col gap-1">
                          {catalogo.map((tipo) => {
                            const c = clave(it, r.subtema, tipo);
                            return (
                              <div key={tipo} className={`flex items-center gap-1 text-[11px] text-slate-700 ${deInstrucciones.has(c) && cantidades[c] ? "-mx-1 rounded bg-amber-100 px-1" : ""}`}>
                                <input
                                  type="number"
                                  min={0}
                                  max={MAX_IA_POR_TIPO}
                                  inputMode="numeric"
                                  disabled={ocupado || !u.analizada}
                                  value={cantidades[c] || ""}
                                  placeholder="0"
                                  aria-label={`${tp.tabla.cantidad}: ${tp.catalogo.tipos[tipo]}`}
                                  onChange={(e) => setCantidades((x) => ({ ...x, [c]: leerCantidad(e.target.value, MAX_IA_POR_TIPO) }))}
                                  className="w-10 shrink-0 rounded border border-slate-300 px-1 py-0.5 text-right text-xs"
                                />
                                <span className="min-w-0 flex-1 leading-tight">{tp.catalogo.tipos[tipo]}</span>
                                <BotonLista
                                  etiqueta={formato(tp.tabla.opcionesDe, { tipo: tp.catalogo.tipos[tipo] })}
                                  activo={Boolean(opciones[c])}
                                  disabled={ocupado}
                                  onClick={() => setVentanaIA({ clave: c, tipo, nombre: r.nombre })}
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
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
                    <td className={`w-56 ${borde} px-2 py-2`}>
                      <ActividadesRenglon
                        vacio={tp.tabla.sinAsignadas}
                        listas={[
                          ...(it === 0 && primero ? [{ titulo: tp.generar.deUnidad, lista: u.asignadas }] : []),
                          ...(primero ? [{ titulo: tp.tabla.generalTema, lista: tema.asignadasGeneral }] : []),
                          { lista: r.asignadas },
                        ]}
                      />
                    </td>
                  </tr>
                );
              });
            })}
          </tbody>
        </table>
      </div>

      {ventanaLibro && (
        <Ventana titulo={tp.tabla.libroTitulo} subtitulo={`${ventanaLibro.renglon.nombre} · ${tp.tabla.libroAyuda}`} onCerrar={() => setVentanaLibro(null)} pie={<Boton type="button" onClick={() => setVentanaLibro(null)}>{tp.tabla.listo}</Boton>}>
          {ventanaLibro.renglon.recursos.length === 0 ? (
            <p className="text-sm text-slate-500">{tp.tabla.sinRecursos}</p>
          ) : (
            <div className="space-y-4">
              {TIPOS_RECURSO.filter((tipo) => ventanaLibro.renglon.recursos.some((x) => x.tipo === tipo)).map((tipo) => (
                <fieldset key={tipo}>
                  <legend className="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">{tp.tipos[tipo]}</legend>
                  <ul className="space-y-1">
                    {ventanaLibro.renglon.recursos
                      .filter((x) => x.tipo === tipo)
                      .map((x) => {
                        const marcado = x.usada || Boolean(elegidos[x.id]);
                        return (
                          <li key={x.id}>
                            <label className={`flex items-start gap-2 rounded-lg px-2 py-1.5 text-sm ${x.usada ? "text-slate-400" : "cursor-pointer hover:bg-slate-50"}`}>
                              <input
                                type="checkbox"
                                className="mt-0.5 accent-tinta-600"
                                checked={marcado}
                                disabled={x.usada}
                                onChange={(e) =>
                                  setElegidos((el) => {
                                    const nuevo = { ...el };
                                    if (e.target.checked) nuevo[x.id] = { tema: ventanaLibro.tema, subtema: ventanaLibro.renglon.subtema, tipo: x.tipo };
                                    else delete nuevo[x.id];
                                    return nuevo;
                                  })
                                }
                              />
                              <span className="min-w-0">
                                <span className="font-medium">{x.titulo}</span>
                                <span className="ml-1 text-xs text-slate-500">{formato(tp.tabla.paginasRecurso, { desde: x.desde, hasta: x.hasta })}</span>
                                {x.usada ? <span className="block text-xs">{tp.tabla.usada}</span> : x.descripcion && <span className="block text-xs text-slate-500">{x.descripcion}</span>}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                  </ul>
                </fieldset>
              ))}
            </div>
          )}
        </Ventana>
      )}

      {ventanaIA && (
        <VentanaOpciones
          tipo={ventanaIA.tipo}
          subtitulo={ventanaIA.nombre}
          valor={opcionesDe(ventanaIA.clave, ventanaIA.tipo)}
          onCambio={(o) => {
            setOpciones((x) => ({ ...x, [ventanaIA.clave]: o }));
            setUltimas((x) => ({ ...x, [ventanaIA.tipo]: o }));
          }}
          onCerrar={() => setVentanaIA(null)}
        />
      )}
    </section>
  );
}

/** Opciones propias de un tipo de actividad con IA (reactivos, duración, modalidad…). */
function VentanaOpciones({ tipo, subtitulo, valor, onCambio, onCerrar }: { tipo: TipoCatalogo; subtitulo: string; valor: OpcionesIA; onCambio: (o: OpcionesIA) => void; onCerrar: () => void }) {
  const { t } = useTextos();
  const tp = t.planeacion;
  const tc = tp.catalogo;
  const poner = (k: string, v: OpcionesIA[keyof OpcionesIA]) => onCambio({ ...valor, [k]: v });
  return (
    <Ventana
      titulo={formato(tp.tabla.opcionesDe, { tipo: tc.tipos[tipo] })}
      subtitulo={subtitulo}
      onCerrar={onCerrar}
      pie={
        <>
          <Boton type="button" variante="secundario" onClick={() => onCambio(opcionesIniciales(tipo))}>
            {tp.tabla.restablecer}
          </Boton>
          <Boton type="button" onClick={onCerrar}>
            {tp.tabla.listo}
          </Boton>
        </>
      }
    >
      <div className="space-y-4">
        {OPCIONES_TIPO[tipo].map((c) => {
          const etiqueta = tc.campos[c.clave];
          if (c.tipo === "numero")
            return (
              <label key={c.clave} className="flex items-center justify-between gap-3 text-sm font-medium text-slate-700">
                {etiqueta}
                <input
                  type="number"
                  min={c.min}
                  max={c.max}
                  value={Number(valor[c.clave] ?? c.inicial)}
                  onChange={(e) => poner(c.clave, Math.max(c.min, Math.min(c.max, Math.round(Number(e.target.value)) || c.min)))}
                  className="w-20 rounded border border-slate-300 px-2 py-1 text-right"
                />
              </label>
            );
          if (c.tipo === "opcion")
            return (
              <fieldset key={c.clave}>
                <legend className="mb-1 text-sm font-medium text-slate-700">{etiqueta}</legend>
                <div className="flex flex-wrap gap-1.5">
                  {VALORES[c.clave].map((v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={valor[c.clave] === v}
                      onClick={() => poner(c.clave, v)}
                      className={`rounded-full px-3 py-1 text-xs ring-1 ${valor[c.clave] === v ? "bg-tinta-600 font-medium text-white ring-tinta-600" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50"}`}
                    >
                      {tc.valores[v]}
                    </button>
                  ))}
                </div>
              </fieldset>
            );
          if (c.tipo === "multiple") {
            const actuales = Array.isArray(valor[c.clave]) ? (valor[c.clave] as string[]) : c.inicial;
            return (
              <fieldset key={c.clave}>
                <legend className="mb-1 text-sm font-medium text-slate-700">{etiqueta}</legend>
                <div className="grid grid-cols-2 gap-1">
                  {VALORES[c.clave].map((v) => (
                    <label key={v} className="flex items-center gap-1.5 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        className="accent-tinta-600"
                        checked={actuales.includes(v)}
                        onChange={(e) => {
                          const otros = actuales.filter((x) => x !== v);
                          const nuevos = e.target.checked ? [...otros, v] : otros;
                          // Al menos uno marcado.
                          if (nuevos.length) poner(c.clave, (VALORES[c.clave] as readonly string[]).filter((x) => nuevos.includes(x)));
                        }}
                      />
                      {tc.valores[v]}
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          }
          return (
            <label key={c.clave} className="block text-sm font-medium text-slate-700">
              {etiqueta}
              {c.clave === "indicaciones" ? (
                <textarea value={String(valor[c.clave] ?? "")} maxLength={c.max} rows={2} onChange={(e) => poner(c.clave, e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm font-normal" />
              ) : (
                <input value={String(valor[c.clave] ?? "")} maxLength={c.max} onChange={(e) => poner(c.clave, e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm font-normal" />
              )}
            </label>
          );
        })}
      </div>
    </Ventana>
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

/**
 * Instrucciones por tipo de actividad (numeral 5) en el encabezado de la planeación: se pueden editar y
 * "Aplicar a la tabla" (la IA las lee y el código pone las cantidades y opciones en cada renglón).
 */
export function InstruccionesPlaneacion({ planId, texto }: { planId: string; texto?: string }) {
  const router = useRouter();
  const { t } = useTextos();
  const tp = t.planeacion;
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState(texto ?? "");
  const [estado, setEstado] = useState<{ tipo: "" | "aplicando" | "error" } | { tipo: "ok"; n: number }>({ tipo: "" });

  async function aplicar() {
    setEstado({ tipo: "aplicando" });
    const n = await aplicarInstruccionesPlaneacion(planId, valor).catch(() => null);
    if (n === null) return setEstado({ tipo: "error" });
    setEstado({ tipo: "ok", n });
    setEditando(false);
    router.refresh();
  }

  return (
    <div className="border-t border-slate-200 bg-white px-4 py-2 text-xs text-slate-600">
      <div className="flex flex-wrap items-start gap-2">
        <b className="shrink-0">{tp.nueva.instruccionesTipos}:</b>
        {!editando && <span className="min-w-0 flex-1 whitespace-pre-line">{texto || <i className="text-slate-400">{tp.generar.instVacio}</i>}</span>}
        {!editando && (
          <span className="ml-auto flex shrink-0 gap-2">
            <button type="button" onClick={() => setEditando(true)} className="rounded border border-slate-300 px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-50">
              {tp.generar.instEditar}
            </button>
            {texto && (
              <button type="button" disabled={estado.tipo === "aplicando"} onClick={aplicar} className="rounded bg-emerald-600 px-2 py-0.5 font-medium text-white hover:bg-emerald-700 disabled:opacity-50">
                {estado.tipo === "aplicando" ? tp.generar.instAplicando : tp.generar.instAplicar}
              </button>
            )}
          </span>
        )}
      </div>
      {editando && (
        <div className="mt-2">
          <TextoAjustable value={valor} onChange={(e) => setValor(e.target.value)} placeholder={tp.nueva.instruccionesEjemplo} maxLength={2000} className="w-full rounded border border-slate-300 px-2 py-1 text-sm text-slate-800" />
          <p className="mt-1 text-[11px] text-slate-500">{tp.nueva.instruccionesAyuda}</p>
          <div className="mt-1 flex gap-2">
            <button type="button" disabled={estado.tipo === "aplicando"} onClick={aplicar} className="rounded bg-emerald-600 px-2 py-0.5 font-medium text-white hover:bg-emerald-700 disabled:opacity-50">
              {estado.tipo === "aplicando" ? tp.generar.instAplicando : tp.generar.instAplicar}
            </button>
            <button type="button" onClick={() => { setEditando(false); setValor(texto ?? ""); }} className="rounded border border-slate-300 px-2 py-0.5 font-medium text-slate-700 hover:bg-slate-50">
              {tp.generar.instCancelar}
            </button>
          </div>
        </div>
      )}
      {estado.tipo === "ok" && <p className="mt-1 text-emerald-700">{estado.n ? formato(tp.generar.instAplicado, { n: estado.n }) : tp.generar.instSinPedidos}</p>}
      {estado.tipo === "error" && <p role="alert" className="mt-1 text-rose-700">{tp.generar.instError}</p>}
    </div>
  );
}

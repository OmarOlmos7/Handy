// Tablero del perfil CREAR (etapa 3): lo comparten la vista del alumno y la del profesor. Todos los
// números vienen calculados de src/lib/perfil/tablero.ts; aquí solo se dibujan.
import { BotonInfografiaCrear } from "@/components/boton-infografia-crear";
import { BotonRutaMejora } from "@/components/boton-ruta-mejora";
import { ChipSolo, EscaleraSolo, ProgresionSolo } from "@/components/solo";
import { esNivelSolo, indiceSolo, type TableroSolo } from "@/lib/perfil/solo";
import { EtapasLogro } from "@/components/etapas-logro";
import { fechaLarga } from "@/components/ui";
import { MarcasTiempo } from "@/components/marcas-tiempo";
import { trazoCurva } from "@/lib/curva-suave";
import { type ColorSemaforo, type EjeTiempo, posicionesEnEje, semaforoAprobadas, semaforoPromedio } from "@/lib/perfil/eje-tiempo";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import type { NivelSolo } from "@/lib/perfil/crear";
import {
  FRANJAS,
  RANGOS_CALIFICACION,
  barrasHorario,
  horarioPorcentual,
  type EtapaGrupo,
  franjaDe,
  type ReporteAlumno,
  type UnidadTablero,
  comparaAutodiagnostico,
  ESPERADO_AUTODIAGNOSTICO,
  etapasARecomendar,
} from "@/lib/perfil/tablero";
import { textoTiempo } from "@/lib/tiempo";
import type { AplicacionStroop, EtapaCrear, RutaMejora } from "@/lib/tipos";

export const tarjetaTablero = "rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_6px_16px_rgba(15,23,42,0.06)]";

/** Orden de los días en el mapa de horario: lunes primero. */
const ORDEN_DIAS = [1, 2, 3, 4, 5, 6, 0];

/** Curva suave de la calificación (0-100) de cada intento, con la línea de 70. Una sola serie. */
export function GraficaEvolucion({
  puntos,
  aprobatoria = 70,
  eje,
}: {
  puntos: { calificacion: number; caso: boolean; titulo: string; fecha?: string }[];
  aprobatoria?: number;
  /** Con eje de tiempo, cada intento va en su fecha y se dibujan cuatro marcas de fecha. */
  eje?: EjeTiempo;
}) {
  const ancho = 640;
  const alto = eje ? 214 : 200;
  const m = { izq: 34, der: 12, arr: 12, aba: eje ? 30 : 22 };
  const w = ancho - m.izq - m.der;
  const h = alto - m.arr - m.aba;
  const xs = eje ? posicionesEnEje(puntos.map((p) => p.fecha ?? ""), eje, m.izq, w) : null;
  const x = (i: number) => (xs ? xs[i] : m.izq + (puntos.length === 1 ? w / 2 : (i * w) / (puntos.length - 1)));
  const y = (v: number) => m.arr + h - (Math.max(0, Math.min(100, v)) * h) / 100;
  const linea = trazoCurva(puntos.map((p, i) => ({ x: x(i), y: y(p.calificacion) })));
  return (
    <svg viewBox={`0 0 ${ancho} ${alto}`} className="h-auto w-full" role="img">
      {[0, 50, 100].map((v) => (
        <g key={v}>
          <line x1={m.izq} x2={ancho - m.der} y1={y(v)} y2={y(v)} stroke="#e2e8f0" strokeWidth={1} />
          <text x={m.izq - 6} y={y(v) + 4} textAnchor="end" fontSize={11} fill="#64748b">
            {v}
          </text>
        </g>
      ))}
      {eje && <MarcasTiempo eje={eje} izq={m.izq} ancho={w} arriba={m.arr} abajo={m.arr + h} />}
      <line x1={m.izq} x2={ancho - m.der} y1={y(aprobatoria)} y2={y(aprobatoria)} stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 4" />
      <text x={m.izq - 6} y={y(aprobatoria) + 4} textAnchor="end" fontSize={11} fill="#475569" fontWeight={600}>
        {aprobatoria}
      </text>
      {puntos.length > 1 && <path d={linea} fill="none" stroke="#2554e8" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
      {puntos.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.calificacion)} r={p.caso ? 4.5 : 5} fill={p.caso ? "#ffffff" : "#2554e8"} stroke={p.caso ? "#2554e8" : "#ffffff"} strokeWidth={2} />
          {/* Área de contacto mayor que la marca, para el tooltip. */}
          <circle cx={x(i)} cy={y(p.calificacion)} r={12} fill="transparent">
            <title>{p.titulo}</title>
          </circle>
        </g>
      ))}
    </svg>
  );
}

/** Mapa de 7 días × 4 franjas con el número de intentos; un solo tono (más oscuro = más intentos). */
export function MapaHorario({
  celdas,
  maximo,
  dias,
  franjas,
  texto,
}: {
  celdas: number[][];
  maximo: number;
  dias: string[];
  franjas: Record<(typeof FRANJAS)[number], string>;
  texto: (dia: string, franja: string, n: number) => string;
}) {
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[17rem] grid-cols-[2.5rem_repeat(4,1fr)] gap-0.5 text-xs">
        <span />
        {FRANJAS.map((f) => (
          <span key={f} className="pb-1 text-center font-medium text-slate-500 capitalize">
            {franjas[f]}
          </span>
        ))}
        {ORDEN_DIAS.map((d) => (
          <div key={d} className="contents">
            <span className="flex items-center font-medium text-slate-600">{dias[d]}</span>
            {FRANJAS.map((f, j) => {
              const n = celdas[d][j];
              const fuerza = maximo ? n / maximo : 0;
              return (
                <span
                  key={f}
                  title={texto(dias[d], franjas[f], n)}
                  className={`flex h-8 items-center justify-center rounded tabular-nums ${n === 0 ? "bg-slate-50 text-slate-300" : fuerza > 0.55 ? "font-semibold text-white" : "font-semibold text-tinta-900"}`}
                  style={
                    n
                      ? {
                          backgroundColor: `color-mix(in srgb, #2554e8 ${Math.round(18 + fuerza * 82)}%, #eef4ff)`,
                        }
                      : undefined
                  }
                >
                  {n || "·"}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Color de cada franja del día en las barras apiladas. */
const COLOR_FRANJA: Record<(typeof FRANJAS)[number], string> = {
  madrugada: "#c7d2fe",
  manana: "#fde68a",
  tarde: "#fdba74",
  noche: "#93c5fd",
};

/** Barras apiladas por día: altura según el total de intentos, tramos con el % en cada franja. */
export function BarrasHorario({
  celdas,
  dias,
  franjas,
  texto,
}: {
  celdas: number[][];
  dias: string[];
  franjas: Record<(typeof FRANJAS)[number], string>;
  texto: (dia: string, franja: string, n: number) => string;
}) {
  const barras = barrasHorario(celdas);
  const maximo = Math.max(1, ...barras.map((b) => b.total));
  return (
    <div>
      <div className="flex h-56 items-end gap-2 border-b border-slate-200 sm:gap-4">
        {ORDEN_DIAS.map((d) => {
          const { total, porcentajes } = barras[d];
          return (
            <div key={d} className="flex h-full flex-1 flex-col items-center justify-end">
              <span className="mb-1 text-sm font-semibold tabular-nums text-slate-800">{total}</span>
              {total > 0 && (
                <div className="flex w-full max-w-16 flex-col-reverse overflow-hidden rounded-t-md" style={{ height: `${(total / maximo) * 85}%` }}>
                  {FRANJAS.map((f, j) =>
                    porcentajes[j] > 0 ? (
                      <div
                        key={f}
                        title={`${texto(dias[d], franjas[f], celdas[d][j])} · ${porcentajes[j]} %`}
                        className="flex min-h-[1.1rem] items-center justify-center border-t border-white/70 text-[10px] font-semibold text-slate-900"
                        style={{
                          flexGrow: porcentajes[j],
                          flexBasis: 0,
                          backgroundColor: COLOR_FRANJA[f],
                        }}
                      >
                        {porcentajes[j]}%
                      </div>
                    ) : null,
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-2 sm:gap-4">
        {ORDEN_DIAS.map((d) => (
          <span key={d} className="flex-1 text-center text-xs font-medium text-slate-600">
            {dias[d]}
          </span>
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        {FRANJAS.map((f) => (
          <li key={f} className="flex items-center gap-1.5 capitalize">
            <span className="h-3 w-3 rounded" style={{ backgroundColor: COLOR_FRANJA[f] }} aria-hidden /> {franjas[f]}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Eje vertical en % con líneas guía, para los histogramas del perfil del grupo. */
function EjePorcentaje({ marcas, tope }: { marcas: number[]; tope: number }) {
  return (
    <>
      {marcas.map((m) => (
        <div key={m} className="pointer-events-none absolute inset-x-0 border-t border-slate-100" style={{ bottom: `${(m / tope) * 100}%` }}>
          <span className="absolute -left-9 -translate-y-1/2 text-[10px] tabular-nums text-slate-400">{m}%</span>
        </div>
      ))}
    </>
  );
}

/**
 * Seguimiento por etapa del grupo: una barra por etapa CREAR sobre una escala de 100 %, con la meta
 * (70 %) punteada y abajo cuántas actividades evaluadas la evidencian.
 */
export function HistogramaEtapasGrupo({
  etapas,
  nombres,
  meta = 70,
  textoMeta,
  textoActividades,
  sinDatos,
  ejeTitulo,
}: {
  etapas: EtapaGrupo[];
  nombres: Record<EtapaCrear, { nombre: string }>;
  meta?: number;
  textoMeta: string;
  textoActividades: (n: number) => string;
  sinDatos: string;
  ejeTitulo?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[34rem] pl-10">
        {ejeTitulo && <p className="-ml-10 mb-2 text-[11px] font-medium text-slate-500">{ejeTitulo}</p>}
        <div className="relative h-64 border-b border-l border-slate-300">
          <EjePorcentaje marcas={[0, 25, 50, 75, 100]} tope={100} />
          <div className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-emerald-600/70" style={{ bottom: `${meta}%` }}>
            <span className="absolute right-1 -translate-y-full pb-0.5 text-[10px] font-semibold text-emerald-700">{textoMeta}</span>
          </div>
          <div className="absolute inset-0 flex items-end gap-3 px-3 sm:gap-5">
            {etapas.map((e) => (
              <div key={e.etapa} className="flex h-full flex-1 flex-col items-center justify-end" title={`${nombres[e.etapa].nombre}: ${e.logro === null ? sinDatos : `${e.logro} %`} · ${textoActividades(e.actividades)}`}>
                <span className={`mb-1 text-sm font-semibold tabular-nums ${e.logro === null ? "text-slate-400" : "text-slate-900"}`}>{e.logro === null ? "—" : `${e.logro}%`}</span>
                <div
                  className={`w-full max-w-20 rounded-t-md ${e.logro === null ? "" : e.logro >= meta ? "bg-emerald-500" : e.logro >= 50 ? "bg-amber-400" : "bg-red-500"}`}
                  style={{ height: `${e.logro ?? 0}%` }}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="mt-1.5 flex gap-3 px-3 sm:gap-5">
          {etapas.map((e) => (
            <div key={e.etapa} className="flex-1 text-center">
              <p className={`text-xs font-medium ${e.logro === null ? "text-slate-400" : "text-slate-700"}`}>{nombres[e.etapa].nombre}</p>
              <p className="text-[11px] text-slate-500 tabular-nums">{textoActividades(e.actividades)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * "Cuándo trabaja el grupo": barras apiladas por día (lunes a domingo). El alto es el % de los
 * intentos de la semana hechos ese día; cada tramo es una franja del día con su frecuencia dentro.
 */
export function HorarioApiladoGrupo({
  celdas,
  dias,
  franjas,
  texto,
  ejeTitulo,
}: {
  celdas: number[][];
  dias: string[];
  franjas: Record<(typeof FRANJAS)[number], string>;
  texto: (dia: string, franja: string, n: number) => string;
  ejeTitulo: string;
}) {
  const { dias: porDia } = horarioPorcentual(celdas);
  const maximo = Math.max(...porDia.map((d) => d.porcentaje));
  // Tope del eje: el día más alto redondeado hacia arriba a decenas (de 10 a 100).
  const tope = Math.min(100, Math.max(10, Math.ceil(maximo / 10) * 10));
  const paso = tope <= 20 ? 5 : tope <= 50 ? 10 : 20;
  const marcas = Array.from({ length: Math.floor(tope / paso) + 1 }, (_, i) => i * paso);
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[30rem] pl-10">
        {ejeTitulo && <p className="-ml-10 mb-2 text-[11px] font-medium text-slate-500">{ejeTitulo}</p>}
        <div className="relative h-64 border-b border-l border-slate-300">
          <EjePorcentaje marcas={marcas} tope={tope} />
          <div className="absolute inset-0 flex items-end gap-2 px-2 sm:gap-4">
            {ORDEN_DIAS.map((d) => {
              const dia = porDia[d];
              return (
                <div key={d} className="flex h-full flex-1 flex-col items-center justify-end">
                  {dia.porcentaje > 0 && <span className="mb-1 text-xs font-semibold tabular-nums text-slate-800">{dia.porcentaje}%</span>}
                  {dia.porcentaje > 0 && (
                    <div className="flex w-full max-w-16 flex-col-reverse overflow-hidden rounded-t-md" style={{ height: `${(dia.porcentaje / tope) * 100}%` }}>
                      {FRANJAS.map((f, j) => {
                        const c = dia.franjas[j];
                        return c.n > 0 ? (
                          <div
                            key={f}
                            title={`${texto(dias[d], franjas[f], c.n)} · ${c.porcentaje} %`}
                            className="flex min-h-[1.1rem] items-center justify-center border-t border-white/70 text-[10px] font-semibold text-slate-900 tabular-nums"
                            style={{ flexGrow: Math.max(c.porcentaje, 1), flexBasis: 0, backgroundColor: COLOR_FRANJA[f] }}
                          >
                            {c.n}
                          </div>
                        ) : null;
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div className="mt-1.5 flex gap-2 px-2 sm:gap-4">
          {ORDEN_DIAS.map((d) => (
            <span key={d} className="flex-1 text-center text-xs font-medium text-slate-600">
              {dias[d]}
            </span>
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
          {FRANJAS.map((f) => (
            <li key={f} className="flex items-center gap-1.5 capitalize">
              <span className="h-3 w-3 rounded" style={{ backgroundColor: COLOR_FRANJA[f] }} aria-hidden /> {franjas[f]}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Histograma de barras verticales: una barra por valor, con su número arriba y etiqueta abajo. */
export function Histograma({
  valores,
  etiquetas,
  titulo,
  color,
  alto = "h-40",
}: {
  valores: number[];
  /** Etiqueta bajo cada barra ("" para dejarla vacía). */
  etiquetas: string[];
  /** Texto al pasar el cursor por cada barra. */
  titulo: (i: number) => string;
  color: (i: number) => string;
  alto?: string;
}) {
  const maximo = Math.max(1, ...valores);
  const angosto = valores.length > 12;
  return (
    <div>
      <div className={`flex ${alto} items-end border-b border-slate-200 ${angosto ? "gap-0.5" : "gap-2 sm:gap-3"}`}>
        {valores.map((v, i) => (
          <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end" title={titulo(i)}>
            {v > 0 && <span className={`mb-0.5 font-semibold tabular-nums text-slate-700 ${angosto ? "text-[9px]" : "text-xs"}`}>{v}</span>}
            <div
              className="w-full rounded-t"
              style={{
                height: v ? `${(v / maximo) * 82}%` : "2px",
                backgroundColor: v ? color(i) : "#e2e8f0",
              }}
            />
          </div>
        ))}
      </div>
      <div className={`mt-1 flex ${angosto ? "gap-0.5" : "gap-2 sm:gap-3"}`}>
        {etiquetas.map((e, i) => (
          <span key={i} className={`min-w-0 flex-1 text-center text-slate-500 ${angosto ? "text-[9px]" : "text-xs"}`}>
            {e}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Fondo, borde y luz de cada color del semáforo de las métricas. */
const SEMAFORO: Record<ColorSemaforo, { caja: string; luz: string }> = {
  rojo: { caja: "bg-red-50 ring-red-200", luz: "bg-red-500" },
  amarillo: { caja: "bg-amber-50 ring-amber-200", luz: "bg-amber-400" },
  verde: { caja: "bg-emerald-50 ring-emerald-200", luz: "bg-emerald-500" },
  azul: { caja: "bg-blue-50 ring-blue-200", luz: "bg-blue-500" },
};

export function Dato({ etiqueta, valor, semaforo, leyenda }: { etiqueta: string; valor: string; semaforo?: ColorSemaforo; leyenda?: string }) {
  const s = semaforo ? SEMAFORO[semaforo] : null;
  return (
    <div className={`rounded-xl px-3 py-2 ring-1 ${s ? s.caja : "bg-slate-50 ring-slate-200"}`} title={leyenda}>
      <p className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">{etiqueta}</p>
      <p className="mt-0.5 flex items-center gap-2 text-lg font-semibold text-slate-900 tabular-nums">
        {s && <span aria-hidden className={`inline-block size-3 shrink-0 rounded-full ${s.luz} ring-2 ring-white`} />}
        {valor}
      </p>
    </div>
  );
}

/**
 * Tablero completo de un alumno en un curso. `vista` cambia los textos (tú/el alumno) y a quién se
 * le cobra la ruta de mejora.
 */
export async function TableroAlumno({
  vista,
  grupoId,
  matricula,
  reporte,
  unidades,
  stroop,
  evidencias,
  titulos,
  ruta,
  costoRuta,
  solo,
  complemento = false,
  parte,
  eje,
}: {
  vista: "alumno" | "profesor";
  grupoId: string;
  /** Solo para la vista del profesor (pide la ruta de ese alumno). */
  matricula?: string;
  reporte: ReporteAlumno;
  unidades: UnidadTablero[] | null;
  stroop: { inicio?: AplicacionStroop; fin?: AplicacionStroop };
  /** Evidencias de cada etapa en el Modelo CREAR del curso. */
  evidencias: Record<EtapaCrear, string>;
  /** Título de cada actividad, por id. */
  titulos: Map<string, string>;
  ruta?: RutaMejora;
  costoRuta: number;
  /** Tablero SOLO de este alumno (calculado con un solo alumno). */
  solo: TableroSolo;
  /**
   * Vista del alumno en "Más de mi perfil": quita lo que ya muestra la página del perfil (SOLO, CREAR,
   * Stroop) y ordena métricas → frecuencia → calificaciones → unidades → recomendaciones.
   */
  complemento?: boolean;
  /**
   * Con `complemento`: "mejora" arma solo "Recomendaciones de mejora" (la página del perfil la pone a
   * todo el ancho, debajo de las dos columnas) y "sinMejora" todo lo demás. Sin valor, todo junto.
   */
  parte?: "mejora" | "sinMejora";
  /** Eje de tiempo del curso (inicio a hoy) para la evolución de calificaciones. */
  eje?: EjeTiempo;
}) {
  const { t, locale } = await textos();
  const tp = t.perfil;
  const tt = tp.tablero;
  const nombreEtapa = (e: EtapaCrear) => tp.crear.etapas[e].nombre;
  const nombreSolo = (n: NivelSolo) => tp.crear.solo[n] ?? n;
  const fecha = (iso: string) => fechaLarga(iso.slice(0, 10), locale);
  const recomendar = etapasARecomendar(reporte);
  const efecto = (a?: AplicacionStroop) => (a && !a.omitida && a.resumen ? a.resumen.efectoMs : null);
  const eIni = efecto(stroop.inicio);
  const eFin = efecto(stroop.fin);

  // Recomendaciones por etapa CREAR (las calcula el código). Van dentro de la tarjeta "Ruta de mejora"
  // (pedido de Omar, 2026-12-04), junto a las que redacta la IA.
  const recomendacionesEtapas = recomendar.length ? (
    <ol className="space-y-3">
      {recomendar.map((e, i) => (
        <li key={e} className="flex gap-3">
          <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-tinta-50 text-xs font-bold text-tinta-700">{i + 1}</span>
          <div className="text-sm">
            <p className="font-semibold text-slate-900">{nombreEtapa(e)}</p>
            <p className="text-slate-700">{tt.recomendacion[e]}</p>
            {evidencias[e] && <p className="mt-0.5 text-xs text-slate-500">{formato(tt.evidencias, { texto: evidencias[e] })}</p>}
          </div>
        </li>
      ))}
    </ol>
  ) : (
    <p className="text-sm text-slate-700">{tt.sinRecomendaciones}</p>
  );
  const graficaEvolucion = (
    <>
      <GraficaEvolucion
        eje={eje}
        puntos={reporte.evolucion.map((p) => ({
          fecha: p.fecha,
          calificacion: p.calificacion,
          caso: p.origen === "caso",
          titulo: formato(tt.intento, {
            actividad: titulos.get(p.actividadId) ?? "",
            n: p.numero,
            fecha: fecha(p.fecha),
            c: p.calificacion,
          }),
        }))}
      />
      <div className="mt-1 flex flex-wrap gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-full bg-tinta-600" />
          {tt.puntoEntrega}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-full border-2 border-tinta-600 bg-white" />
          {tt.puntoCaso}
        </span>
      </div>
    </>
  );
  const seccionEvolucion = reporte.evolucion.length > 0 && (
    <section className={tarjetaTablero}>
      <h2 className="text-base font-semibold text-slate-900">{tt.evolucion}</h2>
      <p className="mb-2 text-xs text-slate-500">{tt.evolucionNota}</p>
      {graficaEvolucion}
    </section>
  );
  const seccionHorario = (
    <section className={tarjetaTablero}>
      <h2 className="text-base font-semibold text-slate-900">{tt.horario}</h2>
      <p className="mb-3 text-xs text-slate-500">{tt.horarioBarrasNota}</p>
      <BarrasHorario celdas={reporte.horario.celdas} dias={tt.diasCortos} franjas={tt.franjas} texto={(dia, franja, n) => formato(tt.celda, { dia, franja, n })} />
      {reporte.horario.masFrecuente && (
        <p className="mt-3 text-sm text-slate-700">
          {formato(tt.masFrecuente, {
            dia: tp.seguimiento.dias[reporte.horario.masFrecuente.dia],
            franja: tt.franjas[reporte.horario.masFrecuente.franja],
          })}
        </p>
      )}
    </section>
  );
  const seccionUnidades = (
    <section className={tarjetaTablero}>
      <h2 className={`${complemento ? "" : "mb-3 "}text-base font-semibold text-slate-900`}>{tt.unidades}</h2>
      {complemento && <p className="mb-3 text-xs text-slate-500">{tt.mas.unidadesNota}</p>}
      {!unidades ? (
        <p className="text-sm text-slate-500">{tt.sinTemario}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="py-1.5 pr-3 font-medium">{tt.columnas.unidad}</th>
                <th className="py-1.5 pr-3 font-medium">{tt.columnas.autodiagnostico}</th>
                <th className="py-1.5 pr-3 text-right font-medium">{tt.columnas.esperado}</th>
                <th className="py-1.5 pr-3 text-right font-medium">{tt.columnas.real}</th>
                <th className="py-1.5 text-right font-medium">{tt.columnas.actividades}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {unidades.map((u) => {
                const c = comparaAutodiagnostico(u);
                return (
                  <tr key={u.unidad}>
                    <td className="py-2 pr-3 font-medium text-slate-900">{u.unidad}</td>
                    <td className="py-2 pr-3 text-slate-700">{u.autodiagnostico ? t.ruta.valoracion.niveles[u.autodiagnostico] : "—"}</td>
                    <td className="py-2 pr-3 text-right text-slate-600 tabular-nums">{u.autodiagnostico ? ESPERADO_AUTODIAGNOSTICO[u.autodiagnostico] : "—"}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      <span className={u.calificacion === null ? "text-slate-400" : u.calificacion >= 70 ? "font-semibold text-emerald-700" : "font-semibold text-red-700"}>
                        {u.calificacion ?? "—"}
                      </span>
                      {c && (
                        <span className="ml-2 text-xs font-normal text-slate-500">
                          {c === "arriba" ? "▲" : c === "abajo" ? "▼" : "="} {tt.comparacion[c]}
                        </span>
                      )}
                    </td>
                    <td className="py-2 text-right tabular-nums">{u.actividades}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
  const seccionRuta = (
    <section className={tarjetaTablero}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-slate-900">{tt.ruta.titulo}</h2>
          <p className="mt-1 text-sm text-slate-600">{tt.ruta.texto}</p>
        </div>
        <div className="text-right">
          <BotonRutaMejora
            grupoId={grupoId}
            matricula={vista === "profesor" ? matricula : undefined}
            texto={ruta ? tt.ruta.regenerar : tt.ruta.boton}
            generando={tt.ruta.generando}
            errorGeneral={tt.errores.general}
            secundario={Boolean(ruta)}
          />
          <p className="mt-1 text-xs text-slate-500">{formato(vista === "alumno" ? tt.ruta.costo : tt.ruta.costoProfesor, { n: costoRuta })}</p>
        </div>
      </div>
      <div className="mt-4 space-y-4 border-t border-slate-100 pt-4 text-sm">
        {ruta && (
          <>
            <p className="text-xs text-slate-500">
              {formato(tt.ruta.generada, { f: fecha(ruta.generadaEn) })} · {ruta.pedidaPor === "profesor" ? tt.ruta.porProfesor : tt.ruta.porAlumno}
            </p>
            <p className="text-slate-800">{ruta.resumen}</p>
            {/* Fortalezas en verde claro y áreas a desarrollar en rojo suave (pedido de Omar, 2026-12-04). */}
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
                <h3 className="font-semibold text-emerald-900">{tt.fortalezas}</h3>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-700">
                  {ruta.fortalezas.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-red-50 p-4 ring-1 ring-red-200">
                <h3 className="font-semibold text-red-900">{tt.areas}</h3>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-700">
                  {ruta.areas.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}
        <div>
          <h3 className="font-semibold text-slate-900">{tt.recomendaciones}</h3>
          <div className={`mt-2 grid gap-4 ${ruta ? "md:grid-cols-2" : ""}`}>
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">{tt.ruta.porEtapa}</p>
              {recomendacionesEtapas}
            </div>
            {ruta && (
              <div>
                <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">{tt.ruta.deLaRuta}</p>
                <ol className="list-decimal space-y-1 pl-5 text-slate-700">
                  {ruta.recomendaciones.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
        {ruta && <p className="text-xs text-slate-500">{tt.ruta.nota}</p>}
      </div>
    </section>
  );
  const seccionStroop = (stroop.inicio || stroop.fin) && (
    <section className={tarjetaTablero}>
      <h2 className="text-base font-semibold text-slate-900">{tt.stroop}</h2>
      <p className="mb-3 text-xs text-slate-500">{tt.stroopNota}</p>
      <div className="grid grid-cols-2 gap-2 sm:max-w-sm">
        <Dato etiqueta={tp.stroop.momento.inicio} valor={stroop.inicio?.omitida ? tp.stroop.omitida : eIni === null ? "—" : formato(tp.stroop.ms, { n: eIni })} />
        <Dato etiqueta={tp.stroop.momento.fin} valor={stroop.fin?.omitida ? tp.stroop.omitida : eFin === null ? "—" : formato(tp.stroop.ms, { n: eFin })} />
      </div>
      <p className="mt-3 text-sm text-slate-700">
        {eIni !== null && eFin !== null
          ? eFin < eIni
            ? formato(tt.stroopBajo, { n: eIni - eFin })
            : eFin > eIni
              ? formato(tt.stroopSubio, { n: eFin - eIni })
              : tt.stroopIgual
          : !stroop.fin
            ? tt.stroopPendiente
            : ""}
      </p>
    </section>
  );
  const fr = reporte.frecuencia;
  const tm = tt.mas;
  const fechaCorta = (lunes: string) =>
    new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(new Date(`${lunes}T00:00:00Z`));
  const etiquetaRango = (i: number) =>
    i === RANGOS_CALIFICACION.length - 1 ? `${RANGOS_CALIFICACION[i]}-100` : `${RANGOS_CALIFICACION[i]}-${RANGOS_CALIFICACION[i + 1] - 1}`;
  const momento = reporte.horario.masFrecuente ? `${tp.seguimiento.dias[reporte.horario.masFrecuente.dia]} (${tt.franjas[reporte.horario.masFrecuente.franja]})` : null;

  const seccionMejora = (
    <>
      <div className="pt-2">
        <h2 className="text-lg font-semibold text-slate-900">{tm.mejora}</h2>
        <p className="text-sm text-slate-600">{tm.mejoraNota}</p>
      </div>
      {seccionRuta}
    </>
  );
  if (complemento && parte === "mejora") return <div className="space-y-4">{seccionMejora}</div>;
  if (complemento) {
    return (
      <div className="space-y-4">
        <section className={tarjetaTablero}>
          <h2 className="mb-3 text-base font-semibold text-slate-900">{tm.metricas}</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            <Dato
              etiqueta={tt.resumen.calificacion}
              valor={reporte.calificacion === null ? "—" : String(reporte.calificacion)}
              semaforo={reporte.calificacion === null ? undefined : semaforoPromedio(reporte.calificacion)}
              leyenda={tm.semaforoPromedio}
            />
            <Dato
              etiqueta={tm.aprobadas}
              valor={fr.aprobadas === null ? "—" : `${fr.aprobadas} %`}
              semaforo={fr.aprobadas === null ? undefined : semaforoAprobadas(fr.aprobadas)}
              leyenda={tm.semaforoAprobadas}
            />
            <Dato etiqueta={tt.resumen.actividades} valor={String(reporte.actividades)} />
            <Dato etiqueta={tt.resumen.intentos} valor={String(reporte.intentos)} />
            <Dato etiqueta={tt.resumen.casos} valor={String(reporte.casos)} />
            <Dato
              etiqueta={tt.resumen.mejora}
              valor={
                reporte.mejoraCasos === null
                  ? "—"
                  : formato(tt.resumen.puntos, {
                      n: `${reporte.mejoraCasos > 0 ? "+" : ""}${reporte.mejoraCasos}`,
                    })
              }
            />
            <Dato etiqueta={tt.resumen.tiempo} valor={reporte.segundos ? textoTiempo(reporte.segundos) : "—"} />
            <Dato etiqueta={tm.minutos} valor={fr.minutosPorIntento === null ? "—" : String(fr.minutosPorIntento)} />
            <Dato etiqueta={tm.dias} valor={String(fr.diasActivos)} />
            <Dato etiqueta={tm.semanal} valor={fr.promedioSemanal === null ? "—" : String(fr.promedioSemanal)} />
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex gap-1" aria-hidden>
              {(["rojo", "amarillo", "verde", "azul"] as const).map((c) => (
                <span key={c} className={`inline-block size-2.5 rounded-full ${SEMAFORO[c].luz}`} />
              ))}
            </span>
            <span className="font-semibold text-slate-600">{tm.semaforo}.</span> {tm.semaforoLeyenda}
          </p>
          {momento && (
            <p className="mt-3 text-sm text-slate-700">
              {formato(tm.perfil, {
                momento,
                a: fr.semanasActivas,
                b: fr.porSemana.length,
                d: fr.diasActivos,
              })}
            </p>
          )}
        </section>

        <section className={tarjetaTablero}>
          <h2 className="text-base font-semibold text-slate-900">{tm.frecuencia}</h2>
          <p className="mb-4 text-xs text-slate-500">{tm.frecuenciaNota}</p>
          <h3 className="text-sm font-semibold text-slate-800">{tm.porDia}</h3>
          <p className="mb-2 text-xs text-slate-500">{tt.horarioBarrasNota}</p>
          <BarrasHorario celdas={reporte.horario.celdas} dias={tt.diasCortos} franjas={tt.franjas} texto={(dia, franja, n) => formato(tt.celda, { dia, franja, n })} />
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-800">{tm.porHora}</h3>
              <Histograma
                valores={fr.porHora}
                etiquetas={fr.porHora.map((_, h) => (h % 3 === 0 ? String(h) : ""))}
                titulo={(h) => formato(tm.hora, { h, n: fr.porHora[h] })}
                color={(h) => COLOR_FRANJA[franjaDe(h)]}
              />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">{tm.porSemana}</h3>
              <p className="mb-2 text-xs text-slate-500">{tm.porSemanaNota}</p>
              <Histograma
                valores={fr.porSemana.map((x) => x.intentos)}
                etiquetas={fr.porSemana.map((x, i) => (fr.porSemana.length <= 8 || i % 2 === 0 ? fechaCorta(x.lunes) : ""))}
                titulo={(i) =>
                  formato(tm.semana, {
                    f: fechaCorta(fr.porSemana[i].lunes),
                    n: fr.porSemana[i].intentos,
                  })
                }
                color={() => "#a5b4fc"}
              />
            </div>
          </div>
        </section>

        <section className={tarjetaTablero}>
          <h2 className="text-base font-semibold text-slate-900">{tm.calificaciones}</h2>
          <p className="mb-3 text-xs text-slate-500">{tm.histogramaNota}</p>
          <div>
            <Histograma
              valores={reporte.histograma}
              etiquetas={reporte.histograma.map((_, i) => etiquetaRango(i))}
              titulo={(i) =>
                formato(tm.rango, {
                  r: etiquetaRango(i),
                  n: reporte.histograma[i],
                })
              }
              color={(i) => (RANGOS_CALIFICACION[i] < 70 ? "#fca5a5" : "#86efac")}
              alto="h-36"
            />
          </div>
          {reporte.evolucion.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-slate-800">{tt.evolucion}</h3>
              <p className="mb-2 text-xs text-slate-500">{tt.evolucionNota}</p>
              {graficaEvolucion}
            </div>
          )}
        </section>

        {seccionUnidades}

        {/* El profesor también ve la prueba de Stroop (el alumno la ve en su diagnóstico inicial). */}
        {vista === "profesor" && seccionStroop}

        {parte !== "sinMejora" && seccionMejora}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className={tarjetaTablero}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Dato etiqueta={tt.resumen.calificacion} valor={reporte.calificacion === null ? "—" : String(reporte.calificacion)} />
          <Dato etiqueta={tt.resumen.nivel} valor={nombreSolo(reporte.nivel)} />
          <Dato etiqueta={tt.resumen.actividades} valor={String(reporte.actividades)} />
          <Dato etiqueta={tt.resumen.intentos} valor={String(reporte.intentos)} />
          <Dato etiqueta={tt.resumen.casos} valor={String(reporte.casos)} />
          <Dato etiqueta={tt.resumen.tiempo} valor={reporte.segundos ? textoTiempo(reporte.segundos) : "—"} />
          <Dato
            etiqueta={tt.resumen.mejora}
            valor={
              reporte.mejoraCasos === null
                ? "—"
                : formato(tt.resumen.puntos, {
                    n: `${reporte.mejoraCasos > 0 ? "+" : ""}${reporte.mejoraCasos}`,
                  })
            }
          />
        </div>
      </section>

      <PerfilEtapasCrear reporte={reporte} titulo={tt.perfilEtapas} />

      <SeccionSolo vista={vista} solo={solo} titulos={titulos} progresion={reporte.evolucion} fecha={fecha} />

      {seccionEvolucion}

      {seccionHorario}

      {seccionUnidades}

      {seccionStroop}

      {seccionRuta}
    </div>
  );
}

/** Logro del alumno en cada etapa CREAR del curso con sus fortalezas y áreas a desarrollar. */
export async function PerfilEtapasCrear({
  reporte,
  titulo,
  subtitulo,
  infografia = false,
}: {
  reporte: Pick<ReporteAlumno, "porEtapa" | "fortalezas" | "areas">;
  titulo: string;
  subtitulo?: string;
  /** Barras con los colores de la infografía CREAR y botón para verla (página del perfil, pedido de Omar 2026-12-04). */
  infografia?: boolean;
}) {
  const { t } = await textos();
  const tp = t.perfil;
  const tt = tp.tablero;
  const tc = tp.reporte.crear;
  const nombreEtapa = (e: EtapaCrear) => tp.crear.etapas[e].nombre;
  return (
    <section className={tarjetaTablero}>
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <h2 className={`${subtitulo ? "" : "mb-3 "}text-base font-semibold text-slate-900`}>{titulo}</h2>
        {infografia && <BotonInfografiaCrear texto={tc.verInfografia} cerrar={tc.cerrar} alt={tc.infografia} />}
      </div>
      {subtitulo && <p className="mb-4 text-sm text-slate-600">{subtitulo}</p>}
      <EtapasLogro porEtapa={reporte.porEtapa} nombres={tp.crear.etapas} sinDatos={tp.seguimiento.sinDatosEtapa} colores={infografia} />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-emerald-50/60 p-3 ring-1 ring-emerald-200">
          <h3 className="text-sm font-semibold text-emerald-900">{tt.fortalezas}</h3>
          {reporte.fortalezas.length ? (
            <ul className="mt-1 space-y-0.5 text-sm text-slate-800">
              {reporte.fortalezas.map((x) => (
                <li key={x.etapa}>
                  ✓ {nombreEtapa(x.etapa)} · <span className="font-semibold tabular-nums">{x.logro}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-slate-600">{tt.sinFortalezas}</p>
          )}
        </div>
        <div className="rounded-xl bg-amber-50/60 p-3 ring-1 ring-amber-200">
          <h3 className="text-sm font-semibold text-amber-900">{tt.areas}</h3>
          {reporte.areas.length ? (
            <ul className="mt-1 space-y-0.5 text-sm text-slate-800">
              {reporte.areas.map((x) => (
                <li key={x.etapa}>
                  ▲ {nombreEtapa(x.etapa)} · <span className="font-semibold tabular-nums">{x.logro}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-slate-600">{tt.sinAreas}</p>
          )}
        </div>
      </div>
    </section>
  );
}

/** Nivel SOLO del alumno: escalera del curso, por unidad, por actividad (contra lo que exige) y progresión. */
async function SeccionSolo({
  vista,
  solo,
  titulos,
  progresion,
  fecha,
}: {
  vista: "alumno" | "profesor";
  solo: TableroSolo;
  titulos: Map<string, string>;
  progresion: ReporteAlumno["evolucion"];
  fecha: (iso: string) => string;
}) {
  const { t } = await textos();
  const ts = t.perfil.solo;
  const nombres = t.perfil.crear.solo;
  const ab = ts.abreviaturas;
  const yo = solo.estudiantes[0];
  if (!yo) return null;
  const chip = (n?: NivelSolo, corto = false) => <ChipSolo nivel={n} abreviatura={n && ab[n]} nombre={n && nombres[n]} soloAbreviatura={corto} />;
  const puntos = progresion.filter((p) => esNivelSolo(p.nivel));
  return (
    <section className={tarjetaTablero}>
      <h2 className="text-base font-semibold text-slate-900">{ts.tituloAlumno}</h2>
      <p className="text-sm text-slate-600">{ts.subtituloAlumno}</p>
      <p className="mt-0.5 mb-4 text-xs text-slate-500">{ts.significado}</p>
      <p className="mb-2 text-xs font-medium text-slate-600">{vista === "alumno" ? ts.tuNivel : ts.nivelAlumno}</p>
      <EscaleraSolo nivel={yo.curso} abreviaturas={ab} nombres={nombres} descripciones={ts.descripciones} />

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {solo.unidades.length > 0 && (
          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-900">{ts.unidades}</h3>
            <ul className="divide-y divide-slate-100 text-sm">
              {solo.unidades.map((u, i) => (
                <li key={u.unidad} className="flex items-center justify-between gap-3 py-1.5">
                  <span className="text-slate-700">{u.unidad}</span>
                  {chip(yo.unidades[i])}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-900">{ts.actividades}</h3>
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr>
                <th className="py-1 pr-2 font-medium">{ts.columnas.actividad}</th>
                <th className="py-1 pr-2 font-medium">{ts.columnas.exige}</th>
                <th className="py-1 font-medium">{ts.columnas.alcanzado}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {solo.actividades.map((a) => {
                const mio = yo.actividades[a.actividadId];
                const ok = a.exige && mio ? indiceSolo(mio) >= indiceSolo(a.exige) : null;
                return (
                  <tr key={a.actividadId}>
                    <td className="py-1.5 pr-2 text-slate-700">{titulos.get(a.actividadId)}</td>
                    <td className="py-1.5 pr-2">{chip(a.exige, true)}</td>
                    <td className="py-1.5">
                      {chip(mio, true)}
                      {ok !== null && <p className={`mt-0.5 text-xs ${ok ? "text-emerald-700" : "text-amber-700"}`}>{ok ? `✓ ${ts.alcanzo}` : `▲ ${ts.noAlcanzo}`}</p>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-slate-500">{ts.exigeNota}</p>
        </div>
      </div>

      {puntos.length > 1 && (
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-slate-900">{ts.progresion}</h3>
          <p className="mb-2 text-xs text-slate-500">{ts.progresionNota}</p>
          <ProgresionSolo
            abreviaturas={ab}
            puntos={puntos.map((p) => ({
              nivel: p.nivel as NivelSolo,
              titulo: `${titulos.get(p.actividadId) ?? ""} · ${fecha(p.fecha)}: ${nombres[p.nivel as NivelSolo]}`,
            }))}
          />
        </div>
      )}
    </section>
  );
}

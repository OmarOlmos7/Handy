// Piezas del tablero de analíticas del alumno en un curso: insights, frecuencia de acceso semanal,
// top temas y recomendaciones de autoestudio. Los números llegan calculados (lib/analiticas-alumno,
// lib/accesos); aquí solo se dibujan.
import Link from "next/link";
import type { ReactNode } from "react";
import type { FrecuenciaAcceso } from "@/lib/accesos";
import { ordenHallazgos, type Hallazgo, type Recomendacion, type TonoHallazgo } from "@/lib/analiticas-alumno";
import type { Acierto } from "@/lib/portal-alumno";
import type { Diccionario } from "@/lib/i18n/diccionario";
import { formato } from "@/lib/i18n/idiomas";
import { colorDesempeno } from "@/lib/escala-color";
import { escalaEje, trazoCurva } from "@/lib/curva-suave";
import type { HistogramaTiempo } from "@/lib/tiempo-plataforma";
import { fechaLarga } from "./ui";

const num = (n: number) => n.toLocaleString("es-MX", { maximumFractionDigits: 1 });

const ESTILO_TONO: Record<TonoHallazgo, { caja: string; barra: string }> = {
  bien: { caja: "bg-emerald-50 ring-emerald-200 text-emerald-950", barra: "bg-emerald-500" },
  atencion: { caja: "bg-amber-50 ring-amber-200 text-amber-950", barra: "bg-amber-500" },
  alerta: { caja: "bg-red-50 ring-red-200 text-red-950", barra: "bg-red-500" },
  info: { caja: "bg-sky-50 ring-sky-200 text-sky-950", barra: "bg-sky-500" },
};

/** Tarjetas de insights del curso: primero lo favorable, luego las recomendaciones y al final las áreas de mejora. */
export function Hallazgos({ hallazgos, t }: { hallazgos: Hallazgo[]; t: Diccionario }) {
  const th = t.analiticasAlumno.hallazgos;
  if (hallazgos.length === 0) return <p className="text-sm text-slate-500">{th.sinDatos}</p>;
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {ordenHallazgos(hallazgos).map((h) => {
        const e = ESTILO_TONO[h.tono];
        return (
          <li key={h.clave} className={`relative flex gap-3 overflow-hidden rounded-xl py-3 pr-4 pl-5 ring-1 ${e.caja}`}>
            <span aria-hidden className={`absolute inset-y-0 left-0 w-1.5 ${e.barra}`} />
            <span aria-hidden className="text-2xl leading-none">
              {h.icono}
            </span>
            <p className="text-sm leading-snug">{formato(th.textos[h.clave], h.valores)}</p>
          </li>
        );
      })}
    </ul>
  );
}

function Mini({ titulo, valor, detalle }: { titulo: string; valor: string; detalle?: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2">
      <p className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">{titulo}</p>
      <p className="text-lg font-semibold text-slate-900 tabular-nums">{valor}</p>
      {detalle && <p className="text-[11px] text-slate-500">{detalle}</p>}
    </div>
  );
}

/** Frecuencia de acceso: resumen, visitas por día (esta semana contra las anteriores, con franjas del día) y por semana. */
export function FrecuenciaSemanal({ f, hoy, t, locale }: { f: FrecuenciaAcceso; hoy: string; t: Diccionario; locale: string }) {
  const tf = t.analiticasAlumno.frecuencia;
  const diferencia = f.estaSemana.veces - f.semanaPasada.veces;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Mini
          titulo={tf.estaSemana}
          valor={String(f.estaSemana.veces)}
          detalle={`${tf.visitas.toLowerCase()} · ${diferencia > 0 ? "▲" : diferencia < 0 ? "▼" : "="} ${Math.abs(diferencia)}`}
        />
        <Mini titulo={tf.semanaPasada} valor={String(f.semanaPasada.veces)} detalle={tf.visitas.toLowerCase()} />
        <Mini titulo={tf.diasActivos} valor={formato(tf.diasActivosDe, { n: f.estaSemana.diasActivos })} detalle={`${f.estaSemana.minutos} ${tf.minutos}`} />
        <Mini titulo={tf.racha} valor={formato(f.racha === 1 ? tf.rachaDia1 : tf.rachaDias, { n: f.racha })} />
      </div>

      {f.total === 0 ? (
        <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">{tf.sinAccesos}</p>
      ) : null}

      {/* Visitas por día: barras apiladas por franja del día (esta semana) y, encima, la línea suave
          de esta semana en rojo junto a las de semanas anteriores para comparar. */}
      <div>
        <h3 className="text-sm font-semibold text-slate-800">{tf.porDia}</h3>
        <p className="mb-3 text-xs text-slate-500">{tf.porDiaNota}</p>
        <GraficaDias f={f} hoy={hoy} t={t} />
        {f.diaFavorito !== null && <p className="mt-2 text-xs text-slate-500">{formato(tf.favorito, { dia: tf.diasLargos[f.diaFavorito - 1] })}</p>}
      </div>

      {/* Últimas semanas, unidas por una línea suave; la semana actual en rojo. */}
      <div>
        <h3 className="text-sm font-semibold text-slate-800">{tf.historial}</h3>
        <p className="mb-3 text-xs text-slate-500">{tf.historialNota}</p>
        <GraficaSemanas f={f} t={t} locale={locale} />
      </div>
    </div>
  );
}

/** Colores de las franjas del día (mañana, tarde, noche, madrugada) y de las visitas sin hora. */
const COLOR_FRANJA = ["#fcd34d", "#7dd3fc", "#818cf8", "#475569"];
const COLOR_SIN_HORA = "#e2e8f0";
const ROJO = "#dc2626";
/** Semanas anteriores: la pasada más marcada; las demás, más tenues. */
const LINEAS_ANTERIORES = [
  { color: "#475569", ancho: 2 },
  { color: "#94a3b8", ancho: 1.75 },
  { color: "#cbd5e1", ancho: 1.5 },
];
/** Lienzo de las gráficas de líneas: 0-ANCHO en x, 0-100 en y (se estira al tamaño de la caja). */
const ANCHO = 700;
const ARRIBA = 6;
const ABAJO = 100;

/** y del lienzo (0-100) para un valor con la escala dada. */
const yDe = (v: number, tope: number) => ABAJO - (v / tope) * (ABAJO - ARRIBA);

/** Eje vertical con líneas guía; los hijos (SVG y puntos) van encima del área de la gráfica. */
function Lienzo({ tope, paso, alto, etiquetas, children }: { tope: number; paso: number; alto: string; etiquetas: ReactNode; children: ReactNode }) {
  const marcas = Array.from({ length: Math.floor(tope / paso) + 1 }, (_, i) => i * paso);
  return (
    <div>
      <div className="flex">
        <div className={`relative w-7 shrink-0 ${alto}`}>
          {marcas.map((m) => (
            <span key={m} className="absolute right-1.5 -translate-y-1/2 text-[10px] text-slate-400 tabular-nums" style={{ top: `${yDe(m, tope)}%` }}>
              {m}
            </span>
          ))}
        </div>
        <div className={`relative flex-1 ${alto}`}>
          {marcas.map((m) => (
            <span key={m} aria-hidden className={`absolute inset-x-0 border-t ${m === 0 ? "border-slate-300" : "border-dashed border-slate-100"}`} style={{ top: `${yDe(m, tope)}%` }} />
          ))}
          {children}
        </div>
      </div>
      <div className="mt-1.5 flex pl-7">{etiquetas}</div>
    </div>
  );
}

/** Punto (círculo HTML para que no se deforme al estirar el SVG) con su valor encima. */
function PuntoValor({ x, y, valor, titulo, color, grande }: { x: number; y: number; valor?: number; titulo: string; color: string; grande?: boolean }) {
  return (
    <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }} title={titulo}>
      {valor !== undefined && (
        <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 rounded bg-white/90 px-1 text-[11px] font-bold tabular-nums" style={{ color }}>
          {valor}
        </span>
      )}
      <span className={`block rounded-full ring-2 ring-white ${grande ? "size-3" : "size-2"}`} style={{ background: color }} />
    </div>
  );
}

function GraficaDias({ f, hoy, t }: { f: FrecuenciaAcceso; hoy: string; t: Diccionario }) {
  const tf = t.analiticasAlumno.frecuencia;
  // Semanas anteriores (la pasada primero), hasta tres, para comparar día por día.
  const anteriores = f.historial.slice(0, -1).reverse().slice(0, LINEAS_ANTERIORES.length);
  const actual = f.semana.filter((d) => d.dia <= hoy);
  const maximo = Math.max(0, ...f.semana.map((d) => d.veces), ...anteriores.flatMap((s) => s.dias.map((d) => d.veces)));
  const { tope, paso } = escalaEje(maximo);
  const xDe = (i: number) => ((i + 0.5) / 7) * 100;
  const puntos = (dias: { veces: number }[]) => dias.map((d, i) => ({ x: (xDe(i) / 100) * ANCHO, y: yDe(d.veces, tope) }));
  const trazoActual = trazoCurva(puntos(actual));
  return (
    <div>
      <Lienzo
        tope={tope}
        paso={paso}
        alto="h-56"
        etiquetas={f.semana.map((d, i) => (
          <span key={d.dia} className={`flex-1 text-center text-xs ${d.dia === hoy ? "font-bold text-red-700" : "text-slate-500"}`}>
            {tf.dias[i]}
            <span className="block text-[10px] font-normal text-slate-400 tabular-nums">{d.dia > hoy ? "" : `${d.minutos}′`}</span>
          </span>
        ))}
      >
        {/* Barras apiladas por franja del día, debajo de las líneas. */}
        {f.semana.map((d, i) => {
          if (d.dia > hoy || d.veces === 0) return null;
          const conHora = d.franjas.reduce((s, n) => s + n, 0);
          const tramos = [...d.franjas.map((n, k) => ({ n, color: COLOR_FRANJA[k] })), { n: Math.max(0, d.veces - conHora), color: COLOR_SIN_HORA }];
          return (
            <div
              key={d.dia}
              className="absolute flex w-[9%] max-w-12 -translate-x-1/2 flex-col-reverse overflow-hidden rounded-t-md opacity-80"
              style={{ left: `${xDe(i)}%`, top: `${yDe(d.veces, tope)}%`, bottom: 0 }}
              title={formato(tf.detalleFranjas, { dia: tf.diasLargos[i], a: d.franjas[0], b: d.franjas[1], c: d.franjas[2], d: d.franjas[3] })}
            >
              {tramos.map((tr, k) => (tr.n > 0 ? <span key={k} style={{ flexGrow: tr.n, background: tr.color }} /> : null))}
            </div>
          );
        })}
        <svg viewBox={`0 0 ${ANCHO} 100`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          {anteriores
            .map((s, k) => (
              <path
                key={s.lunes}
                d={trazoCurva(puntos(s.dias))}
                fill="none"
                stroke={LINEAS_ANTERIORES[k].color}
                strokeWidth={LINEAS_ANTERIORES[k].ancho}
                strokeDasharray="6 5"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            ))
            .reverse()}
          <path d={trazoActual} fill="none" stroke={ROJO} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {actual.map((d, i) => (
          <PuntoValor
            key={d.dia}
            x={xDe(i)}
            y={yDe(d.veces, tope)}
            valor={d.veces}
            color={ROJO}
            grande={d.dia === hoy}
            titulo={formato(tf.detalleDia, { dia: tf.diasLargos[i], v: d.veces, m: d.minutos })}
          />
        ))}
      </Lienzo>
      {/* Leyenda: líneas de semanas y franjas de las barras. */}
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-[3px] w-5 rounded-full" style={{ background: ROJO }} />
          <strong className="font-semibold text-red-700">{tf.lineaActual}</strong> · {f.estaSemana.veces}
        </li>
        {anteriores.map((s, k) => (
          <li key={s.lunes} className="flex items-center gap-1.5">
            <span aria-hidden className="w-5 border-t-2 border-dashed" style={{ borderColor: LINEAS_ANTERIORES[k].color }} />
            {k === 0 ? tf.lineaPasada : formato(tf.lineaHace, { n: k + 1 })} · {s.veces}
          </li>
        ))}
      </ul>
      <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
        {tf.franjas.map((nombre, k) => (
          <li key={nombre} className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-sm" style={{ background: COLOR_FRANJA[k] }} />
            {nombre}
          </li>
        ))}
        {f.semana.some((d) => d.veces > d.franjas.reduce((s, n) => s + n, 0)) && (
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-sm" style={{ background: COLOR_SIN_HORA }} />
            {tf.sinHora}
          </li>
        )}
      </ul>
    </div>
  );
}

function GraficaSemanas({ f, t, locale }: { f: FrecuenciaAcceso; t: Diccionario; locale: string }) {
  const tf = t.analiticasAlumno.frecuencia;
  const n = f.historial.length;
  const { tope, paso } = escalaEje(Math.max(0, ...f.historial.map((s) => s.veces)));
  const xDe = (i: number) => ((i + 0.5) / n) * 100;
  const puntos = f.historial.map((s, i) => ({ x: (xDe(i) / 100) * ANCHO, y: yDe(s.veces, tope) }));
  const fechaCorta = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <Lienzo
      tope={tope}
      paso={paso}
      alto="h-36"
      etiquetas={f.historial.map((s, i) => (
        <span key={s.lunes} className={`flex-1 text-center text-[10px] sm:text-xs ${i === n - 1 ? "font-bold text-red-700" : "text-slate-500"}`}>
          {fechaCorta.format(new Date(`${s.lunes}T12:00:00Z`))}
        </span>
      ))}
    >
      <svg viewBox={`0 0 ${ANCHO} 100`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <path d={trazoCurva(puntos)} fill="none" stroke="#4f63d2" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {f.historial.map((s, i) => (
        <PuntoValor
          key={s.lunes}
          x={xDe(i)}
          y={yDe(s.veces, tope)}
          valor={s.veces}
          color={i === n - 1 ? ROJO : "#4f63d2"}
          grande={i === n - 1}
          titulo={formato(tf.semanaDe, { f: fechaLarga(s.lunes, locale), v: s.veces })}
        />
      ))}
    </Lienzo>
  );
}

/** Lista con posición, nombre y barra de acierto (top de temas). */
export function TopTemas({ temas, vacio, aprobatoria }: { temas: Acierto[]; vacio: string; aprobatoria: number }) {
  if (temas.length === 0) return <p className="text-sm text-slate-500">{vacio}</p>;
  return (
    <ol className="space-y-3">
      {temas.map((x, i) => (
        <li key={x.nombre} className="flex items-center gap-3">
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
            style={{ background: colorDesempeno(x.acierto) }}
            aria-hidden
          >
            {i + 1}
          </span>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate text-slate-700" title={x.nombre}>
                {x.nombre}
              </span>
              <span className="font-semibold text-slate-900 tabular-nums">{num(x.acierto)}%</span>
            </div>
            <div className="relative h-2 rounded-full bg-slate-100">
              <div className="h-full rounded-full" style={{ width: `${Math.max(1, Math.min(100, x.acierto))}%`, background: colorDesempeno(x.acierto) }} />
              <div className="absolute inset-y-[-3px] w-px bg-slate-500" style={{ left: `${aprobatoria}%` }} aria-hidden />
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

const ICONO_TIPO = { practica: "📝", manuscrita: "✍️", videos: "🎬", lectura: "📖", tarjetas: "🗂️" } as const;

/** Recomendaciones de autoestudio con su botón para crearla (Pascal abre con tema y tipo). */
export function Recomendaciones({ lista, grupoId, hayTemas, t }: { lista: Recomendacion[]; grupoId: string; hayTemas: boolean; t: Diccionario }) {
  const tr = t.analiticasAlumno.recomendaciones;
  if (lista.length === 0) return <p className="text-sm text-slate-500">{hayTemas ? tr.ninguna : tr.sinTemas}</p>;
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {lista.map((r) => (
        <li key={r.tema} className="flex flex-col gap-3 rounded-xl bg-white p-4 ring-1 ring-slate-200 sm:flex-row sm:items-center">
          <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-2xl">
            {ICONO_TIPO[r.tipo]}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-slate-900">{r.tema}</p>
            <p className="text-xs text-slate-500">
              <span className="font-medium" style={{ color: colorDesempeno(r.acierto) }}>
                {formato(tr.acierto, { p: num(r.acierto) })}
              </span>
              {" · "}
              {t.autoestudio.tipos[r.tipo]}
              {r.hechas > 0 && <> · {r.mejor !== null ? formato(tr.hechas, { n: r.hechas, p: num(r.mejor) }) : formato(tr.hechasSinNota, { n: r.hechas })}</>}
            </p>
            <p className="mt-1 text-sm text-slate-600">{tr.motivos[r.motivo]}</p>
          </div>
          <Link
            href={`/alumno/cursos/${grupoId}/autoestudio?tema=${encodeURIComponent(r.tema)}&tipo=${r.tipo}#estudiar`}
            className="inline-flex shrink-0 items-center justify-center gap-1 rounded-full bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            ✨ {tr.crear}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Colores del histograma de tiempo: actividades del profesor, propias, "Otras" y la plataforma. */
const COLOR_TIEMPO = { profesor: "#3b6ef6", propia: "#14b8a6", otras: "#94a3b8", plataforma: "#8b5cf6" };

/** Tiempo como texto corto en el idioma del alumno: "45 min", "2 h 10 min". */
function textoDuracion(segundos: number, tt: Diccionario["analiticasAlumno"]["tiempo"]) {
  const min = Math.round(segundos / 60);
  if (min < 60) return formato(tt.min, { m: min });
  const h = Math.floor(min / 60);
  return min % 60 ? formato(tt.hMin, { h, m: min % 60 }) : formato(tt.h, { h });
}

/**
 * Histograma de tiempo: una columna por actividad (de más a menos tiempo, "Otras" junta el resto) y,
 * separada al final, la columna del tiempo total en la plataforma en el mismo periodo.
 */
export function HistogramaTiempoAlumno({ h, t, locale }: { h: HistogramaTiempo; t: Diccionario; locale: string }) {
  const tt = t.analiticasAlumno.tiempo;
  const columnas = [
    ...h.barras.map((b) => ({
      clave: b.id,
      nombre: b.id === "otras" ? formato(tt.otras, { n: b.juntas ?? 0 }) : b.nombre,
      segundos: b.segundos,
      color: b.id === "otras" ? COLOR_TIEMPO.otras : b.propia ? COLOR_TIEMPO.propia : COLOR_TIEMPO.profesor,
      plataforma: false,
    })),
    { clave: "plataforma", nombre: tt.plataforma, segundos: h.plataforma, color: COLOR_TIEMPO.plataforma, plataforma: true },
  ];
  const tope = Math.max(60, ...columnas.map((c) => c.segundos));
  const periodo = formato(tt.periodo, { desde: fechaLarga(h.desde, locale), hasta: fechaLarga(h.hasta, locale) });
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-tinta-50 px-2.5 py-1 font-medium text-tinta-800">
          {tt.enActividades}: <strong className="tabular-nums">{textoDuracion(h.actividades, tt)}</strong>
        </span>
        <span className="rounded-full bg-violet-50 px-2.5 py-1 font-medium text-violet-800">
          {tt.plataforma}: <strong className="tabular-nums">{textoDuracion(h.plataforma, tt)}</strong>
        </span>
        <span className="px-1 py-1 text-slate-500">{periodo}</span>
      </div>
      {h.barras.length === 0 && <p className="mb-2 text-xs text-slate-500">{tt.sinActividades}</p>}
      <div className="flex h-52 items-end gap-1.5 border-b border-slate-200 sm:gap-2" role="img" aria-label={periodo}>
        {columnas.map((c) => (
          <div
            key={c.clave}
            className={`group flex h-full min-w-0 flex-1 flex-col justify-end ${c.plataforma ? "ml-2 border-l border-dashed border-slate-300 pl-2 sm:ml-3 sm:pl-3" : ""}`}
            title={`${c.nombre}: ${textoDuracion(c.segundos, tt)}`}
          >
            <span className="mb-1 text-center text-[10px] leading-tight font-semibold tabular-nums text-slate-700 sm:text-[11px]">{textoDuracion(c.segundos, tt)}</span>
            <div
              className="mx-auto w-full max-w-14 rounded-t-md transition-opacity group-hover:opacity-80"
              style={{ height: `${Math.max(1, (c.segundos / tope) * 100)}%`, background: c.color }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5 sm:gap-2">
        {columnas.map((c) => (
          <span
            key={c.clave}
            className={`line-clamp-2 min-w-0 flex-1 text-center text-[11px] leading-tight break-words ${c.plataforma ? "ml-2 pl-2 font-semibold text-violet-800 sm:ml-3 sm:pl-3" : "text-slate-500"}`}
            title={c.nombre}
          >
            {c.nombre}
          </span>
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
        {[
          [COLOR_TIEMPO.profesor, tt.leyendaProfesor],
          [COLOR_TIEMPO.propia, tt.leyendaPropia],
          [COLOR_TIEMPO.plataforma, tt.leyendaPlataforma],
        ].map(([color, texto]) => (
          <li key={texto} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} aria-hidden />
            {texto}
          </li>
        ))}
      </ul>
    </div>
  );
}

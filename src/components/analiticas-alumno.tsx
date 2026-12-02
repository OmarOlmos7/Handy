// Piezas del tablero de analíticas del alumno en un curso: insights, frecuencia de acceso semanal,
// top temas y recomendaciones de autoestudio. Los números llegan calculados (lib/analiticas-alumno,
// lib/accesos); aquí solo se dibujan.
import Link from "next/link";
import type { FrecuenciaAcceso } from "@/lib/accesos";
import type { Hallazgo, Recomendacion, TonoHallazgo } from "@/lib/analiticas-alumno";
import type { Acierto } from "@/lib/portal-alumno";
import type { Diccionario } from "@/lib/i18n/diccionario";
import { formato } from "@/lib/i18n/idiomas";
import { colorDesempeno } from "@/lib/escala-color";
import { fechaLarga } from "./ui";

const num = (n: number) => n.toLocaleString("es-MX", { maximumFractionDigits: 1 });

const ESTILO_TONO: Record<TonoHallazgo, { caja: string; barra: string }> = {
  bien: { caja: "bg-emerald-50 ring-emerald-200 text-emerald-950", barra: "bg-emerald-500" },
  atencion: { caja: "bg-amber-50 ring-amber-200 text-amber-950", barra: "bg-amber-500" },
  alerta: { caja: "bg-red-50 ring-red-200 text-red-950", barra: "bg-red-500" },
  info: { caja: "bg-sky-50 ring-sky-200 text-sky-950", barra: "bg-sky-500" },
};

/** Tarjetas de insights del curso, de lo más urgente a lo informativo. */
export function Hallazgos({ hallazgos, t }: { hallazgos: Hallazgo[]; t: Diccionario }) {
  const th = t.analiticasAlumno.hallazgos;
  if (hallazgos.length === 0) return <p className="text-sm text-slate-500">{th.sinDatos}</p>;
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {hallazgos.map((h) => {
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

/** Frecuencia de acceso: visitas por día de esta semana, resumen y visitas de las últimas semanas. */
export function FrecuenciaSemanal({ f, hoy, t, locale }: { f: FrecuenciaAcceso; hoy: string; t: Diccionario; locale: string }) {
  const tf = t.analiticasAlumno.frecuencia;
  const tope = Math.max(1, ...f.semana.map((d) => d.veces));
  const topeSemanas = Math.max(1, ...f.historial.map((s) => s.veces));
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

      {/* Visitas por día de esta semana, de lunes a domingo; hoy va marcado. */}
      <div>
        <div className="flex h-36 items-end gap-2 border-b border-slate-200">
          {f.semana.map((d, i) => {
            const futuro = d.dia > hoy;
            const esHoy = d.dia === hoy;
            return (
              <div
                key={d.dia}
                className="flex h-full flex-1 flex-col justify-end"
                title={formato(tf.detalleDia, { dia: tf.diasLargos[i], v: d.veces, m: d.minutos })}
              >
                <span className="mb-1 text-center text-xs font-semibold text-slate-700 tabular-nums">{futuro ? "" : d.veces}</span>
                <div
                  className={`mx-auto w-full max-w-12 rounded-t-md ${futuro ? "bg-slate-100" : esHoy ? "bg-tinta-700" : "bg-tinta-500"}`}
                  style={{ height: `${futuro ? 4 : Math.max(3, (d.veces / tope) * 100)}%` }}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-1.5 flex gap-2">
          {f.semana.map((d, i) => (
            <span key={d.dia} className={`flex-1 text-center text-xs ${d.dia === hoy ? "font-bold text-tinta-900" : "text-slate-500"}`}>
              {tf.dias[i]}
              <span className="block text-[10px] font-normal text-slate-400 tabular-nums">{d.dia > hoy ? "" : `${d.minutos}′`}</span>
            </span>
          ))}
        </div>
        {f.diaFavorito !== null && <p className="mt-2 text-xs text-slate-500">{formato(tf.favorito, { dia: tf.diasLargos[f.diaFavorito - 1] })}</p>}
      </div>

      {/* Últimas semanas. */}
      <div>
        <h3 className="text-sm font-semibold text-slate-800">{tf.historial}</h3>
        <p className="mb-2 text-xs text-slate-500">{tf.historialNota}</p>
        <div className="flex h-16 items-end gap-1.5">
          {f.historial.map((s, i) => (
            <div
              key={s.lunes}
              className={`flex-1 rounded-t ${i === f.historial.length - 1 ? "bg-tinta-700" : "bg-tinta-200"}`}
              style={{ height: `${Math.max(4, (s.veces / topeSemanas) * 100)}%` }}
              title={formato(tf.semanaDe, { f: fechaLarga(s.lunes, locale), v: s.veces })}
            />
          ))}
        </div>
      </div>
    </div>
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

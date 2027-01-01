// Reporte de "Mi perfil de aprendizaje" del alumno en un curso: desempeño SOLO, reporte de
// actividades y resumen SOLO + CREAR por unidad. Los números vienen de src/lib/perfil; aquí solo se dibujan.
import { ChipSolo, EscaleraSolo, ProgresionSolo } from "@/components/solo";
import type { EjeTiempo } from "@/lib/perfil/eje-tiempo";
import { tarjetaTablero } from "@/components/tablero-perfil";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { ETAPAS_CREAR, type NivelSolo } from "@/lib/perfil/crear";
import { indiceSolo } from "@/lib/perfil/solo";
import type { EtapaCrear } from "@/lib/tipos";

/** Logro de una etapa como celda de color (verde ≥ 85, ámbar ≥ 70, rojo abajo; gris sin evidencia). */
function CeldaEtapa({ valor, titulo }: { valor?: number; titulo: string }) {
  const color =
    valor === undefined ? "bg-slate-50 text-slate-400" : valor >= 85 ? "bg-emerald-50 text-emerald-800" : valor >= 70 ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-800";
  return (
    <span title={titulo} className={`inline-flex min-w-[2.75rem] justify-center rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ${color}`}>
      {valor === undefined ? "—" : `${valor}%`}
    </span>
  );
}

/** Encabezados cortos de las seis etapas CREAR (con el nombre completo al pasar el cursor). */
async function EncabezadosEtapas() {
  const { t } = await textos();
  const tp = t.perfil;
  return (
    <>
      {ETAPAS_CREAR.map((e) => (
        <th key={e} className="px-1 py-1.5 text-center font-medium" title={tp.crear.etapas[e].nombre}>
          {tp.reporte.cortos[e]}
        </th>
      ))}
    </>
  );
}

/** Nivel SOLO del alumno en el curso: escalera y progresión de sus intentos. */
export async function DesempenoSolo({ nivel, progresion, eje }: { nivel?: NivelSolo; progresion: { nivel: NivelSolo; titulo: string; fecha?: string }[]; eje?: EjeTiempo }) {
  const { t } = await textos();
  const ts = t.perfil.solo;
  const tr = t.perfil.reporte;
  return (
    <section className={tarjetaTablero}>
      <h2 className="text-base font-semibold text-slate-900">{tr.solo.titulo}</h2>
      <p className="text-sm text-slate-600">{ts.subtituloAlumno}</p>
      <p className="mt-0.5 mb-4 text-xs text-slate-500">{ts.significado}</p>
      <p className="mb-2 text-xs font-medium text-slate-600">{ts.tuNivel}</p>
      <EscaleraSolo nivel={nivel} abreviaturas={ts.abreviaturas} nombres={t.perfil.crear.solo} descripciones={ts.descripciones} />
      {progresion.length > 1 && (
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-slate-900">{ts.progresion}</h3>
          <p className="mb-2 text-xs text-slate-500">{ts.progresionNota}</p>
          <ProgresionSolo abreviaturas={ts.abreviaturas} puntos={progresion} eje={eje} />
        </div>
      )}
    </section>
  );
}

export interface FilaActividadPerfil {
  actividadId: string;
  titulo: string;
  unidad?: string;
  /** Calificación (sobre 100) del último intento. */
  calificacion: number;
  intentos: number;
  exige?: NivelSolo;
  nivel?: NivelSolo;
  porEtapa: Partial<Record<EtapaCrear, number>>;
}

/** Tabla de actividades con intentos: calificación, SOLO (exige / alcanzado) y logro por etapa CREAR. */
export async function ReporteActividades({ filas, accion }: { filas: FilaActividadPerfil[]; accion?: React.ReactNode }) {
  const { t } = await textos();
  const tp = t.perfil;
  const tr = tp.reporte;
  const ts = tp.solo;
  const chip = (n?: NivelSolo) => <ChipSolo nivel={n} abreviatura={n && ts.abreviaturas[n]} nombre={n && tp.crear.solo[n]} soloAbreviatura />;
  return (
    <section className={tarjetaTablero}>
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-slate-900">{tr.actividades.titulo}</h2>
          <p className="mt-1 text-sm text-slate-600">{tr.actividades.subtitulo}</p>
        </div>
        {accion}
      </div>
      {filas.length === 0 ? (
        <p className="text-sm text-slate-500">{tr.actividades.vacio}</p>
      ) : (
        <div className="-mx-5 overflow-x-auto px-5">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="py-1.5 pr-3 font-medium">{ts.columnas.actividad}</th>
                <th className="py-1.5 pr-3 text-right font-medium">{tr.columnas.calificacion}</th>
                <th className="py-1.5 pr-2 font-medium">{ts.columnas.exige}</th>
                <th className="py-1.5 pr-2 font-medium">{ts.columnas.alcanzado}</th>
                <EncabezadosEtapas />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filas.map((f) => {
                const ok = f.exige && f.nivel ? indiceSolo(f.nivel) >= indiceSolo(f.exige) : null;
                return (
                  <tr key={f.actividadId} className="align-top">
                    <td className="py-2 pr-3">
                      <p className="font-medium text-slate-900">{f.titulo}</p>
                      <p className="text-xs text-slate-500">
                        {f.unidad ? `${f.unidad} · ` : ""}
                        {f.intentos === 1 ? tr.actividades.unIntento : formato(tr.actividades.intentos, { n: f.intentos })}
                      </p>
                    </td>
                    <td className="py-2 pr-3 text-right">
                      <span className={`font-semibold tabular-nums ${f.calificacion >= 70 ? "text-emerald-700" : "text-red-700"}`}>{f.calificacion}</span>
                    </td>
                    <td className="py-2 pr-2">{chip(f.exige)}</td>
                    <td className="py-2 pr-2">
                      {chip(f.nivel)}
                      {ok !== null && <p className={`mt-0.5 text-xs ${ok ? "text-emerald-700" : "text-amber-700"}`}>{ok ? "✓" : "▲"}</p>}
                    </td>
                    {ETAPAS_CREAR.map((e) => (
                      <td key={e} className="px-1 py-2 text-center">
                        <CeldaEtapa valor={f.porEtapa[e]} titulo={tp.crear.etapas[e].nombre} />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-slate-500">{ts.exigeNota}</p>
        </div>
      )}
    </section>
  );
}

export interface FilaUnidadPerfil {
  unidad: string;
  nivel?: NivelSolo;
  calificacion: number | null;
  actividades: number;
  porEtapa: Partial<Record<EtapaCrear, number>>;
}

/** Resumen por unidad del temario: nivel SOLO, logro y logro por etapa CREAR. */
export async function ResumenUnidades({ filas }: { filas: FilaUnidadPerfil[] | null }) {
  const { t } = await textos();
  const tp = t.perfil;
  const tr = tp.reporte;
  const ts = tp.solo;
  return (
    <section className={tarjetaTablero}>
      <h2 className="text-base font-semibold text-slate-900">{tr.unidades.titulo}</h2>
      <p className="mb-3 text-sm text-slate-600">{tr.unidades.subtitulo}</p>
      {!filas ? (
        <p className="text-sm text-slate-500">{tp.tablero.sinTemario}</p>
      ) : (
        <div className="-mx-5 overflow-x-auto px-5">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="py-1.5 pr-3 font-medium">{ts.columnas.unidad}</th>
                <th className="py-1.5 pr-2 font-medium">{tr.columnas.solo}</th>
                <th className="py-1.5 pr-3 text-right font-medium">{tr.columnas.logro}</th>
                <EncabezadosEtapas />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filas.map((u) => (
                <tr key={u.unidad} className={u.actividades ? "" : "text-slate-400"}>
                  <td className="py-2 pr-3">
                    <p className={u.actividades ? "font-medium text-slate-900" : ""}>{u.unidad}</p>
                    <p className="text-xs text-slate-500">
                      {u.actividades ? (u.actividades === 1 ? tr.unidades.unaActividad : formato(tr.unidades.actividades, { n: u.actividades })) : tr.unidades.sinActividades}
                    </p>
                  </td>
                  <td className="py-2 pr-2">
                    <ChipSolo nivel={u.nivel} abreviatura={u.nivel && ts.abreviaturas[u.nivel]} nombre={u.nivel && tp.crear.solo[u.nivel]} />
                  </td>
                  <td className="py-2 pr-3 text-right tabular-nums">
                    {u.calificacion === null ? "—" : <span className={`font-semibold ${u.calificacion >= 70 ? "text-emerald-700" : "text-red-700"}`}>{u.calificacion}</span>}
                  </td>
                  {ETAPAS_CREAR.map((e) => (
                    <td key={e} className="px-1 py-2 text-center">
                      <CeldaEtapa valor={u.porEtapa[e]} titulo={tp.crear.etapas[e].nombre} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

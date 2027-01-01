"use client";

// Re-evaluación con un clic en Evaluación (paso 5): cada entrega se vuelve a evaluar con un modelo
// superior al que la evaluó (guardado en `Entrega.modeloEvaluacion`). El modelo y su costo los
// calcula el servidor; aquí solo se piden las evaluaciones, una por una.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formato } from "@/lib/i18n/idiomas";
import { useTextos } from "./proveedor-textos";

export interface ReevaluacionEntrega {
  matricula: string;
  nombre: string;
  /** Clave del punto de la escala con que se re-evalúa (p. ej. "medio-bajo"). */
  clave: string;
  /** "Sonnet 5.5 - Bajo". */
  modelo: string;
  /** Con qué se evaluó la última vez. */
  usado: string;
  creditos: number;
}

const estiloBoton =
  "inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-tinta-700 ring-1 ring-tinta-200 hover:bg-tinta-50 disabled:cursor-not-allowed disabled:opacity-50";

async function pedir(actividadId: string, e: ReevaluacionEntrega): Promise<{ ok: true } | { ok: false; error: string; detener: boolean }> {
  const r = await fetch(`/api/evaluar/${actividadId}/${encodeURIComponent(e.matricula)}?reevaluar=1&punto=${e.clave}`, { method: "POST" });
  if (r.ok) return { ok: true };
  const j = await r.json().catch(() => ({}));
  // Sin créditos (402) o actividad sin rúbrica lista (409): no tiene caso seguir con las demás.
  return { ok: false, error: j.error ?? "error", detener: r.status === 402 || r.status === 409 };
}

/** "Reevaluar con IA" de un alumno (vista individual). Sin `entrega`, el botón aparece apagado. */
export function ReevaluarConIA({ actividadId, entrega }: { actividadId: string; entrega?: ReevaluacionEntrega }) {
  const router = useRouter();
  const { t, locale } = useTextos();
  const te = t.profesor.evaluacionIndividual;
  const [enCurso, setEnCurso] = useState(false);
  const [aviso, setAviso] = useState("");

  async function reevaluar() {
    if (!entrega) return;
    const c = entrega.creditos.toLocaleString(locale);
    if (!confirm(formato(te.confirmarUno, { nombre: entrega.nombre, m: entrega.modelo, c }))) return;
    setEnCurso(true);
    setAviso("");
    try {
      const r = await pedir(actividadId, entrega);
      setAviso(r.ok ? formato(te.listoUno, { m: entrega.modelo }) : formato(te.errorReevaluar, { e: r.error }));
      if (r.ok) router.refresh();
    } catch {
      setAviso(t.profesor.reevaluar.sinConexion);
    }
    setEnCurso(false);
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={reevaluar}
        disabled={!entrega || enCurso}
        title={entrega ? formato(te.reevaluarIAAyuda, { u: entrega.usado, m: entrega.modelo, c: entrega.creditos.toLocaleString(locale) }) : te.sinSuperior}
        className={estiloBoton}
      >
        <span aria-hidden>✨</span> {enCurso ? te.reevaluando : te.reevaluarIA}
      </button>
      {aviso && (
        <span className="text-xs text-slate-600" role="status">
          {aviso}
        </span>
      )}
    </span>
  );
}

/** "Reevaluar todas" de la lista general: una por una, cada una con su modelo superior. */
export function ReevaluarTodas({ actividadId, entregas }: { actividadId: string; entregas: ReevaluacionEntrega[] }) {
  const router = useRouter();
  const { t, locale } = useTextos();
  const te = t.profesor.evaluacionIndividual;
  const [actual, setActual] = useState<{ i: number; nombre: string } | null>(null);
  const [errores, setErrores] = useState<string[]>([]);
  const [listas, setListas] = useState<number | null>(null);
  const total = entregas.reduce((s, e) => s + e.creditos, 0);
  const c = (Math.round(total * 100) / 100).toLocaleString(locale);

  async function reevaluar() {
    if (!confirm(formato(te.confirmarTodas, { n: entregas.length, c }))) return;
    setErrores([]);
    setListas(null);
    let hechas = 0;
    for (const [i, e] of entregas.entries()) {
      setActual({ i: i + 1, nombre: e.nombre });
      try {
        const r = await pedir(actividadId, e);
        if (r.ok) hechas++;
        else {
          setErrores((x) => [...x, `${e.nombre}: ${r.error}`]);
          if (r.detener) break;
        }
      } catch {
        setErrores((x) => [...x, `${e.nombre}: ${t.profesor.reevaluar.sinConexion}`]);
      }
      router.refresh();
    }
    setActual(null);
    setListas(hechas);
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={reevaluar}
        disabled={entregas.length === 0 || actual !== null}
        title={entregas.length ? formato(te.ayudaTodas, { n: entregas.length, c }) : te.sinSuperior}
        className={estiloBoton}
      >
        <span aria-hidden>✨</span> {actual ? formato(te.progreso, { i: actual.i, n: entregas.length, nombre: actual.nombre }) : te.reevaluarTodas}
      </button>
      {listas !== null && (
        <p className="text-xs text-slate-600" role="status">
          {formato(te.listoTodas, { n: listas })}
        </p>
      )}
      {errores.map((x) => (
        <p key={x} className="text-xs text-error">
          {x}
        </p>
      ))}
    </div>
  );
}

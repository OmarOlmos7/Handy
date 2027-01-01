"use client";

// Periodos de evaluación del curso: cuántos (1 a 4) y las fechas de cada uno. Se usa en el alta de
// curso y en el engrane de la tarjeta. Manda la lista en el campo oculto `periodos` (JSON).
import { dividirFechas, ErrorPeriodos, leerPeriodos, MAX_PERIODOS } from "@/lib/periodos-evaluacion";
import { formato } from "@/lib/i18n/idiomas";
import type { PeriodoEvaluacion } from "@/lib/tipos";
import { Basculante } from "./basculante";
import { useTextos } from "./proveedor-textos";
import { campo } from "./ui";

export type PeriodoCampo = { inicio: string; fin: string };

/** Lista inicial para el editor: los periodos guardados o uno sin fechas. */
export function periodosIniciales(periodos?: PeriodoEvaluacion[]): PeriodoCampo[] {
  return periodos?.length ? periodos.map((p) => ({ inicio: p.inicio, fin: p.fin })) : [{ inicio: "", fin: "" }];
}

export function CamposPeriodos({
  valor,
  alCambiar,
  inicioCurso,
  finCurso,
  chico = false,
  nombre,
}: {
  valor: PeriodoCampo[];
  alCambiar: (v: PeriodoCampo[]) => void;
  /** Fechas del curso, para proponer las de los periodos al cambiar cuántos son. */
  inicioCurso?: string;
  finCurso?: string;
  /** Versión compacta para el engrane de la tarjeta. */
  chico?: boolean;
  /** Nombre del campo oculto con la lista en JSON (para formularios con `action`). */
  nombre?: string;
}) {
  const { t } = useTextos();
  const tp = t.periodos;
  const n = valor.length;
  const claseCampo = chico ? `${campo} !px-2 !py-1.5` : campo;
  // Aviso en cuanto las fechas no cuadran (el servidor vuelve a revisarlas al guardar).
  const completo = valor.every((p) => p.inicio && p.fin);
  let aviso = "";
  if (completo || n === 1) {
    try {
      leerPeriodos(valor);
    } catch (e) {
      if (e instanceof ErrorPeriodos) aviso = tp.errores[e.clave];
    }
  }

  function cambiarNumero(nuevo: number) {
    if (nuevo === n) return;
    // Propone fechas repartiendo el curso (las del curso o, si no hay, de los periodos ya escritos).
    const desde = inicioCurso || valor[0]?.inicio;
    const hasta = finCurso || valor.at(-1)?.fin;
    const propuestas = dividirFechas(desde, hasta, nuevo);
    alCambiar(nuevo === 1 && !inicioCurso && !finCurso && !valor[0]?.inicio ? [{ inicio: "", fin: "" }] : propuestas);
  }

  function cambiar(i: number, clave: keyof PeriodoCampo, v: string) {
    alCambiar(valor.map((p, j) => (j === i ? { ...p, [clave]: v } : p)));
  }

  return (
    <fieldset className={chico ? "space-y-2" : "space-y-3"}>
      <legend className={chico ? "text-sm font-semibold text-slate-900" : "text-sm font-medium text-slate-700"}>📆 {tp.titulo}</legend>
      {nombre && <input type="hidden" name={nombre} value={JSON.stringify(valor)} />}
      <Basculante
        etiqueta={tp.numero}
        opciones={Array.from({ length: MAX_PERIODOS }, (_, i) => ({ valor: String(i + 1), texto: String(i + 1) }))}
        valor={String(n)}
        onCambio={(v) => cambiarNumero(Number(v))}
      />
      {valor.map((p, i) => (
        <div key={i} className={`grid items-end gap-2 ${chico ? "grid-cols-2" : "grid-cols-[6.5rem_1fr_1fr]"}`}>
          {chico ? (
            <p className="col-span-2 -mb-1 text-xs font-semibold text-tinta-700">{formato(tp.periodo, { n: i + 1 })}</p>
          ) : (
            <p className="pb-2.5 text-sm font-semibold text-tinta-700">{formato(tp.periodo, { n: i + 1 })}</p>
          )}
          <label className={chico ? "block text-xs font-medium text-slate-500" : "block text-xs font-medium text-slate-600"}>
            {tp.inicio}
            <input
              type="date"
              value={p.inicio}
              onChange={(e) => cambiar(i, "inicio", e.target.value)}
              aria-label={`${formato(tp.periodo, { n: i + 1 })} · ${tp.inicio}`}
              required={n > 1}
              className={claseCampo}
            />
          </label>
          <label className={chico ? "block text-xs font-medium text-slate-500" : "block text-xs font-medium text-slate-600"}>
            {tp.fin}
            <input
              type="date"
              value={p.fin}
              min={p.inicio || undefined}
              onChange={(e) => cambiar(i, "fin", e.target.value)}
              aria-label={`${formato(tp.periodo, { n: i + 1 })} · ${tp.fin}`}
              required={n > 1}
              className={claseCampo}
            />
          </label>
        </div>
      ))}
      {aviso && <p className="text-xs font-medium text-error">{aviso}</p>}
      <p className="text-xs text-slate-500">{n === 1 ? tp.ayudaUno : tp.ayuda}</p>
    </fieldset>
  );
}

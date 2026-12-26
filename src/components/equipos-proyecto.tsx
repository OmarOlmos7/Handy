"use client";

// Paso C de la ruta del proyecto: los equipos en tarjetas. Cada tarjeta lleva el nombre del equipo y
// sus integrantes, elegidos de la lista del curso (un alumno solo puede estar en un equipo). El
// número de equipos se elige con el basculante (2-6 o "+"), igual que en la información general.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { guardarEquipos } from "@/app/acciones-proyecto";
import { formato } from "@/lib/i18n/idiomas";
import { MAX_EQUIPOS, ajustarNumeroEquipos, nuevoIdCorto } from "@/lib/proyectos";
import type { EquipoProyecto } from "@/lib/tipos";
import { CantidadBasculante } from "./cantidad-basculante";
import { useTextos } from "./proveedor-textos";
import { Boton } from "./ui";

const TONOS = ["border-t-tinta-500", "border-t-emerald-500", "border-t-amber-500", "border-t-fuchsia-500", "border-t-sky-500", "border-t-orange-500"];

export function EquiposProyecto({
  proyectoId,
  grupoId,
  inicial,
  alumnos,
  etapasPorEquipo,
}: {
  proyectoId: string;
  grupoId: string;
  inicial: EquipoProyecto[];
  alumnos: { matricula: string; nombre: string }[];
  /** Nombres de las etapas que se evalúan por equipo. */
  etapasPorEquipo: string[];
}) {
  const { t } = useTextos();
  const tm = t.proyecto.modelo;
  const tq = t.altaProyecto.equipos;
  const router = useRouter();
  const [equipos, setEquipos] = useState<EquipoProyecto[]>(inicial);
  const [tamano, setTamano] = useState(4);
  const [estado, setEstado] = useState<"listo" | "guardando" | "guardado" | "error">("listo");
  const [mensaje, setMensaje] = useState("");
  const [pendiente, iniciar] = useTransition();

  const cambiar = (lista: EquipoProyecto[]) => {
    setEquipos(lista);
    if (estado !== "listo") setEstado("listo");
  };
  const cambiarEquipo = (i: number, cambio: Partial<EquipoProyecto>) => cambiar(equipos.map((q, k) => (k === i ? { ...q, ...cambio } : q)));
  const numero = (n: number) => {
    if (n === equipos.length) return;
    if (equipos.slice(n).some((q) => q.matriculas.length > 0) && !confirm(tq.confirmarMenos)) return;
    cambiar(ajustarNumeroEquipos(equipos, n, (i) => formato(tm.equipoN, { n: i + 1 })));
  };
  const conEquipo = new Set(equipos.flatMap((q) => q.matriculas));
  const sinEquipo = alumnos.filter((a) => !conEquipo.has(a.matricula));
  const nombreDe = (m: string) => alumnos.find((a) => a.matricula === m)?.nombre ?? m;
  const armarAlAzar = () => {
    const lista = [...alumnos].sort(() => Math.random() - 0.5);
    const n = Math.max(2, Math.min(10, tamano));
    const cuantos = equipos.length || Math.max(1, Math.round(lista.length / n));
    const nuevos = ajustarNumeroEquipos(equipos, cuantos, (i) => formato(tm.equipoN, { n: i + 1 })).map((q) => ({ ...q, matriculas: [] as string[] }));
    lista.forEach((a, i) => nuevos[i % cuantos].matriculas.push(a.matricula));
    cambiar(nuevos);
  };

  function guardar() {
    setEstado("guardando");
    iniciar(async () => {
      const r = await guardarEquipos(proyectoId, equipos).catch(() => ({ error: "general" as const }));
      if ("ok" in r) {
        setEstado("guardado");
        router.refresh();
      } else {
        setEstado("error");
        setMensaje(t.proyecto.errores[r.error] ?? t.proyecto.errores.general);
      }
    });
  }

  const faltan = equipos.some((q) => q.matriculas.length === 0);

  return (
    <div className="space-y-5 pb-24">
      <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-base font-semibold text-slate-900">👥 {tq.titulo}</h2>
        <p className="mt-1 text-sm text-slate-600">{tq.pasoAyuda}</p>
        <p className="mt-1 text-xs text-slate-500">{etapasPorEquipo.length ? formato(tq.porEquipo, { lista: etapasPorEquipo.join(", ") }) : tq.ningunaPorEquipo}</p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <CantidadBasculante
            etiqueta={tq.cuantos}
            opciones={[2, 3, 4, 5, 6]}
            valor={equipos.length}
            onCambio={numero}
            maximo={MAX_EQUIPOS}
            textoOtro={tq.otro}
            preguntaOtro={tq.cuantosOtro}
            textoMaximo={formato(t.altaProyecto.etapas.maximo, { n: MAX_EQUIPOS })}
            ayuda={equipos.length ? undefined : tq.sinEquipos}
          />
          {alumnos.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
              {tm.armarAzar}
              <input type="number" min={2} max={10} value={tamano} onChange={(e) => setTamano(Number(e.target.value))} className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-sm" />
              {tm.integrantes}
              <Boton type="button" variante="secundario" className="px-3 py-1.5" onClick={armarAlAzar}>
                {tm.armar}
              </Boton>
            </div>
          )}
        </div>
        {alumnos.length === 0 && (
          <p className="mt-3 rounded-lg bg-aviso-suave p-3 text-sm text-aviso">
            {tq.sinAlumnos}{" "}
            <Link href={`/profesor/grupos/${grupoId}/alumnos`} className="font-semibold underline">
              {tq.listaAlumnos}
            </Link>
          </p>
        )}
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {equipos.map((q, i) => (
          <article key={q.id} className={`flex flex-col rounded-xl border-t-4 bg-white p-4 shadow-sm ring-1 ring-slate-200 ${TONOS[i % TONOS.length]}`}>
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-base" aria-hidden>
                👥
              </span>
              <label className="min-w-0 flex-1">
                <span className="sr-only">{tm.nombreEquipo}</span>
                <input
                  value={q.nombre}
                  maxLength={80}
                  placeholder={tm.nombreEquipo}
                  onChange={(e) => cambiarEquipo(i, { nombre: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <Boton
                type="button"
                variante="fantasma"
                className="px-2 py-1 text-error hover:bg-error-suave"
                aria-label={tq.quitarEquipo}
                title={tq.quitarEquipo}
                onClick={() => {
                  if (q.matriculas.length && !confirm(tq.confirmarMenos)) return;
                  cambiar(equipos.filter((_, k) => k !== i));
                }}
              >
                ✕
              </Boton>
            </div>
            <p className="mt-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {tq.integrantes} · {q.matriculas.length}
            </p>
            {q.matriculas.length === 0 ? (
              <p className="mt-1 text-xs text-slate-400 italic">{tq.sinIntegrantes}</p>
            ) : (
              <ol className="mt-1 space-y-1">
                {q.matriculas.map((m, k) => (
                  <li key={m} className="flex items-center gap-2 rounded-lg bg-slate-50 px-2 py-1 text-sm text-slate-800">
                    <span className="w-5 text-right text-xs text-slate-400">{k + 1}.</span>
                    <span className="min-w-0 flex-1 truncate">{nombreDe(m)}</span>
                    <button
                      type="button"
                      className="text-slate-400 hover:text-error"
                      aria-label={`${tm.quitar} ${nombreDe(m)}`}
                      onClick={() => cambiarEquipo(i, { matriculas: q.matriculas.filter((x) => x !== m) })}
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ol>
            )}
            {sinEquipo.length > 0 && (
              <select
                className="mt-3 w-full rounded-lg border border-dashed border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-600"
                value=""
                aria-label={tq.agregarIntegrante}
                onChange={(e) => e.target.value && cambiarEquipo(i, { matriculas: [...q.matriculas, e.target.value] })}
              >
                <option value="">{tq.agregarIntegrante}</option>
                {sinEquipo.map((a) => (
                  <option key={a.matricula} value={a.matricula}>
                    {a.nombre}
                  </option>
                ))}
              </select>
            )}
          </article>
        ))}
        {equipos.length < MAX_EQUIPOS && (
          <button
            type="button"
            onClick={() => cambiar([...equipos, { id: nuevoIdCorto("q"), nombre: formato(tm.equipoN, { n: equipos.length + 1 }), matriculas: [] }])}
            className="grid min-h-32 place-items-center rounded-xl border-2 border-dashed border-slate-300 p-4 text-sm font-medium text-slate-600 hover:border-tinta-400 hover:text-tinta-700"
          >
            + {tm.agregarEquipo}
          </button>
        )}
      </div>
      {sinEquipo.length > 0 && equipos.length > 0 && (
        <p className="text-xs text-slate-500">
          {tm.sinEquipo}: {sinEquipo.map((a) => a.nombre).join(", ")}
        </p>
      )}

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-end gap-3">
          <p className="mr-auto text-sm" role="status">
            {estado === "error" ? (
              <span className="text-error">{mensaje}</span>
            ) : estado === "guardado" ? (
              <span className="text-acierto">✓ {tq.guardado}</span>
            ) : faltan && alumnos.length > 0 ? (
              <span className="text-aviso">⚠ {tq.faltanIntegrantes}</span>
            ) : null}
          </p>
          <Boton type="button" onClick={guardar} disabled={pendiente || estado === "guardando"}>
            {estado === "guardando" ? tm.guardando : tq.guardar}
          </Boton>
          {estado === "guardado" && (
            // Último paso del alta: la evaluación de cada etapa se hace en Actividades proyecto.
            <Link href={`/profesor/grupos/${grupoId}?vista=proyecto`} className="rounded-lg bg-tinta-50 px-3 py-2 text-sm font-semibold text-tinta-700 hover:bg-tinta-100">
              {t.altaProyecto.flujo.listo}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

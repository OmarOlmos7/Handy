"use client";

// Etapa del proyecto en el paso A, plegable: arriba el resumen (nombre, fechas, peso, rúbrica,
// evaluadores) y al abrirla sus datos: nombre, tipo, descripción, fechas de inicio y término, peso,
// entregables, la rúbrica de la etapa con un prompt para la IA (aceptar o pedir cambios) y los
// profesores que la evalúan. La rúbrica lleva un espacio para los comentarios de los evaluadores.
import Link from "next/link";
import { useState } from "react";
import { formato } from "@/lib/i18n/idiomas";
import { ICONO_ETAPA, MAX_ENTREGABLES, TIPOS_ETAPA, nivelesDe, nuevoIdCorto, revisarRubricaEtapa, valoresTipoEtapa } from "@/lib/proyectos";
import type { CriterioProyecto, EntregableProyecto, EtapaProyecto, NivelProyecto, TipoEtapaProyecto } from "@/lib/tipos";
import { useTextos } from "./proveedor-textos";
import { tonoNivel } from "./rubrica-proyecto";
import { TextoAjustable } from "./texto-ajustable";
import { Boton, campo } from "./ui";

export const COLORES_ETAPA = ["bg-tinta-500", "bg-emerald-500", "bg-amber-500", "bg-fuchsia-500", "bg-sky-500", "bg-orange-500", "bg-violet-500", "bg-teal-500", "bg-rose-500", "bg-lime-500"];

export type Evaluador = { id: string; nombre: string; correo: string };

const fechaCorta = (f?: string) => (f ? f.split("-").reverse().join("/") : undefined);

/** Rúbrica en tabla (elementos × niveles) con la columna de comentarios de los evaluadores, solo lectura. */
export function TablaRubrica({ criterios, niveles }: { criterios: CriterioProyecto[]; niveles: NivelProyecto[] }) {
  const { t } = useTextos();
  const tr = t.altaProyecto.rubrica;
  const te = t.altaProyecto.etapas;
  return (
    <div className="overflow-x-auto rounded-lg bg-white ring-1 ring-slate-200">
      <table className="w-full min-w-[44rem] border-collapse text-xs">
        <thead>
          <tr className="text-left font-semibold text-slate-700">
            <th className="w-48 border-b border-slate-200 px-2 py-1.5">{tr.elemento}</th>
            {niveles.map((n, i) => (
              <th key={i} className={`border-b border-l border-slate-200 px-2 py-1.5 ${tonoNivel(i, niveles.length)}`}>
                <span className="block">{n.nombre}</span>
                <span className="block font-normal text-slate-500">{formato(tr.rango, { a: n.min, b: n.max })}</span>
              </th>
            ))}
            <th className="w-44 border-b border-l border-slate-200 bg-slate-50 px-2 py-1.5">💬 {te.comentariosEvaluadores}</th>
          </tr>
        </thead>
        <tbody>
          {criterios.map((c) => (
            <tr key={c.id} className="align-top">
              <td className="border-b border-slate-200 px-2 py-1.5">
                <span className="block font-semibold text-slate-900">
                  {c.nombre} · {c.porcentaje} %
                </span>
                {c.descripcion && <span className="block text-slate-500">{c.descripcion}</span>}
              </td>
              {niveles.map((_, i) => (
                <td key={i} className={`border-b border-l border-slate-200 px-2 py-1.5 text-slate-700 ${tonoNivel(i, niveles.length)}`}>
                  {c.niveles[i]}
                </td>
              ))}
              <td className="border-b border-l border-slate-200 bg-slate-50 px-2 py-1.5">
                <span className="block min-h-10 rounded border border-dashed border-slate-300" title={te.comentariosEspacio} aria-label={te.comentariosEspacio} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-2 py-1.5 text-[11px] text-slate-500">💬 {te.comentariosEspacio}</p>
    </div>
  );
}

export function EtapaPlegable({
  etapa: e,
  indice: i,
  total,
  abierta,
  onAlternar,
  onCambio,
  onMover,
  onQuitar,
  evaluadores,
  onEvaluadores,
  onInvitar,
  onAceptarRubrica,
  generarRubrica,
  enlaceRubrica,
  entregas,
}: {
  etapa: EtapaProyecto;
  indice: number;
  total: number;
  abierta: boolean;
  onAlternar: () => void;
  onCambio: (cambio: Partial<EtapaProyecto>) => void;
  onMover: (d: -1 | 1) => void;
  onQuitar: () => void;
  /** Evaluadores del proyecto (el dueño primero). */
  evaluadores: Evaluador[];
  onEvaluadores: (ids: string[]) => void;
  /** Invita a un profesor por correo para esta etapa; devuelve el error, si lo hubo. */
  onInvitar: (correo: string) => Promise<string | undefined>;
  onAceptarRubrica: (criterios: CriterioProyecto[], niveles: NivelProyecto[]) => void;
  /** Pide a la IA la rúbrica de la etapa con estas indicaciones; devuelve los elementos o lanza el error. */
  generarRubrica: (etapa: EtapaProyecto, niveles: NivelProyecto[], indicaciones: string) => Promise<CriterioProyecto[]>;
  /** Vínculo al paso B con esta etapa (solo con el proyecto ya creado). */
  enlaceRubrica?: string;
  /** Equipos (o alumnos) que ya entregaron evidencia en la etapa. */
  entregas?: { entregadas: number; total: number; porEquipo: boolean; porcentaje: number };
}) {
  const { t } = useTextos();
  const tp = t.proyecto;
  const tm = tp.modelo;
  const ti = t.altaProyecto.info;
  const te = t.altaProyecto.etapas;
  const niveles = nivelesDe(e, [tp.niveles.excelente, tp.niveles.bueno, tp.niveles.suficiente, tp.niveles.insuficiente]);
  const [propuesta, setPropuesta] = useState<CriterioProyecto[] | null>(null);
  const [cambiosAbiertos, setCambiosAbiertos] = useState(false);
  const [cambios, setCambios] = useState("");
  const [generando, setGenerando] = useState(false);
  const [errorIA, setErrorIA] = useState("");
  const [correo, setCorreo] = useState("");
  const [errorEvaluador, setErrorEvaluador] = useState("");
  const [invitando, setInvitando] = useState(false);

  const rubricaLista = revisarRubricaEtapa(e) === undefined;
  const asignados = evaluadores.filter((x) => !e.evaluadores?.length || e.evaluadores.includes(x.id));
  const efectivos = asignados.length ? asignados : evaluadores;
  const entregables = e.entregables ?? [];
  const cambiarEntregable = (k: number, cambio: Partial<EntregableProyecto>) => onCambio({ entregables: entregables.map((d, x) => (x === k ? { ...d, ...cambio } : d)) });
  const idPanel = `etapa-${e.id}`;

  async function generar(conCambios: boolean) {
    setGenerando(true);
    setErrorIA("");
    const previa = propuesta ?? e.criterios;
    const indicaciones = conCambios
      ? `${e.promptRubrica ?? ""}\n\n${cambios}\n\n${previa.map((c) => `- ${c.nombre} (${c.porcentaje} %)`).join("\n")}`
      : (e.promptRubrica ?? "");
    try {
      const criterios = await generarRubrica(e, niveles, indicaciones.slice(0, 2000));
      setPropuesta(criterios);
      setCambiosAbiertos(false);
      setCambios("");
    } catch (err) {
      setErrorIA(err instanceof Error ? err.message : tm.noSeGenero);
    } finally {
      setGenerando(false);
    }
  }

  async function invitar() {
    setInvitando(true);
    setErrorEvaluador("");
    const error = await onInvitar(correo);
    setInvitando(false);
    if (error) setErrorEvaluador(error);
    else setCorreo("");
  }

  const fechas = e.fechaInicio || e.fecha ? `${fechaCorta(e.fechaInicio) ?? "…"} → ${fechaCorta(e.fecha) ?? te.sinFecha}` : ti.sinFechas;
  const textoEntregas =
    entregas && entregas.total > 0
      ? formato(entregas.porEquipo ? te.entregasEquipos : te.entregasAlumnos, { p: entregas.porcentaje, e: entregas.entregadas, t: entregas.total })
      : te.sinEntregas;
  const resumen = [
    formato(efectivos.length === 1 ? te.evaluadores1 : te.evaluadoresN, { n: efectivos.length }),
    e.conEvidencia && entregables.length ? formato(entregables.length === 1 ? te.entregables1 : te.entregablesN, { n: entregables.length }) : undefined,
  ].filter(Boolean);

  return (
    <article className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      <header className="flex flex-wrap items-center gap-2 px-4 py-3 sm:px-5">
        <button type="button" onClick={onAlternar} aria-expanded={abierta} aria-controls={idPanel} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <svg viewBox="0 0 20 20" className={`h-4 w-4 shrink-0 text-slate-500 transition ${abierta ? "rotate-90" : ""}`} fill="currentColor" aria-hidden>
            <path d="M7 4l6 6-6 6z" />
          </svg>
          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold text-white ${COLORES_ETAPA[i % COLORES_ETAPA.length]}`}>{i + 1}</span>
          <span className="text-xl" aria-hidden>
            {ICONO_ETAPA[e.tipo]}
          </span>
          <span className="min-w-0">
            {/* Compacta: nombre y, después, fechas, % de ponderación y % de entregas. */}
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold text-slate-900">{e.nombre.trim() || formato(tm.etapa, { n: i + 1 })}</span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">📅 {fechas}</span>
              <span className="rounded-full bg-tinta-50 px-2 py-0.5 text-xs font-semibold text-tinta-700">⚖️ {e.peso} %</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${entregas?.porcentaje ? "bg-acierto-suave text-acierto" : "bg-slate-100 text-slate-600"}`}>📥 {textoEntregas}</span>
            </span>
            <span className="mt-0.5 block truncate text-xs text-slate-500">{resumen.join(" · ")}</span>
          </span>
        </button>
        {e.cerradaEn && <span className="rounded-full bg-acierto-suave px-2 py-0.5 text-xs font-medium text-acierto">✓ {tp.alumno.estados.cerrada}</span>}
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${rubricaLista ? "bg-acierto-suave text-acierto" : "bg-aviso-suave text-aviso"}`}>
          📋 {rubricaLista ? t.altaProyecto.rubrica.lista : `${t.altaProyecto.flujo.pasos.rubrica[0]}: ${t.altaProyecto.rubrica.pendiente}`}
        </span>
        <span className="flex gap-1">
          <Boton type="button" variante="fantasma" className="px-2 py-1" onClick={() => onMover(-1)} disabled={i === 0} aria-label={tm.subir}>
            ↑
          </Boton>
          <Boton type="button" variante="fantasma" className="px-2 py-1" onClick={() => onMover(1)} disabled={i === total - 1} aria-label={tm.bajar}>
            ↓
          </Boton>
          <Boton type="button" variante="fantasma" className="px-2 py-1 text-error hover:bg-error-suave" onClick={onQuitar} disabled={total <= 1} aria-label={tm.quitarEtapa}>
            ✕
          </Boton>
        </span>
      </header>

      {abierta && (
        <div id={idPanel} className="space-y-4 border-t border-slate-100 p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              {tm.nombreEtapa}
              <input value={e.nombre} maxLength={120} onChange={(ev) => onCambio({ nombre: ev.target.value })} className={campo} />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              {tm.tipo}
              <select
                value={e.tipo}
                onChange={(ev) => {
                  const tipo = ev.target.value as TipoEtapaProyecto;
                  onCambio({ tipo, ...valoresTipoEtapa(tipo) });
                }}
                className={campo}
              >
                {TIPOS_ETAPA.map((x) => (
                  <option key={x} value={x}>
                    {ICONO_ETAPA[x]} {tp.tipos[x]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium text-slate-700">
            {te.descripcion}
            <TextoAjustable minFilas={2} value={e.instrucciones} onChange={(ev) => onCambio({ instrucciones: ev.target.value })} className={campo} placeholder={te.ejemploDescripcion} />
            <span className="mt-1 block text-xs font-normal text-slate-500">{te.descripcionAyuda}</span>
          </label>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-sm font-medium text-slate-700">
              {ti.fechaInicio}
              <input type="date" value={e.fechaInicio ?? ""} max={e.fecha} onChange={(ev) => onCambio({ fechaInicio: ev.target.value || undefined })} className={campo} />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              {te.fechaFin}
              <input type="date" value={e.fecha ?? ""} min={e.fechaInicio} onChange={(ev) => onCambio({ fecha: ev.target.value || undefined })} className={campo} />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              {tm.peso}
              <input type="number" min={0} max={100} step={1} value={e.peso} onChange={(ev) => onCambio({ peso: Number(ev.target.value) })} className={campo} />
            </label>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ["porEquipo", tm.porEquipo, tm.porEquipoAyuda],
                ["conEvidencia", tm.conEvidencia, tm.conEvidenciaAyuda],
              ] as const
            ).map(([clave, texto, ayuda]) => (
              <label key={clave} className="flex cursor-pointer items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm ring-1 ring-slate-200">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-tinta-600" checked={e[clave]} onChange={(ev) => onCambio({ [clave]: ev.target.checked })} />
                <span>
                  <span className="block font-medium text-slate-800">{texto}</span>
                  <span className="block text-xs text-slate-500">{ayuda}</span>
                </span>
              </label>
            ))}
          </div>

          {/* Entregables: espacios donde el alumno sube su evidencia y la comenta. */}
          {e.conEvidencia && (
            <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">📎 {ti.entregables}</h3>
              <p className="text-xs text-slate-500">{ti.entregablesAyuda}</p>
              {entregables.length === 0 && <p className="mt-2 text-xs text-slate-500 italic">{ti.sinEntregables}</p>}
              <ol className="mt-2 space-y-2">
                {entregables.map((d, k) => (
                  <li key={d.id} className="grid gap-2 rounded-lg bg-white p-3 ring-1 ring-slate-200 sm:grid-cols-[1fr_2fr_auto] sm:items-start">
                    <label className="block text-xs font-medium text-slate-600">
                      {formato(ti.entregable, { n: k + 1 })}
                      <input value={d.nombre} maxLength={120} placeholder={ti.ejemploEntregable} onChange={(ev) => cambiarEntregable(k, { nombre: ev.target.value })} className={campo} />
                    </label>
                    <label className="block text-xs font-medium text-slate-600">
                      {ti.descripcionEntregable}
                      <TextoAjustable value={d.descripcion} onChange={(ev) => cambiarEntregable(k, { descripcion: ev.target.value })} className={campo} />
                    </label>
                    <Boton
                      type="button"
                      variante="fantasma"
                      className="px-2 py-2 text-error hover:bg-error-suave sm:mt-5"
                      aria-label={ti.quitarEntregable}
                      onClick={() => onCambio({ entregables: entregables.filter((_, x) => x !== k) })}
                    >
                      ✕
                    </Boton>
                  </li>
                ))}
              </ol>
              {entregables.length < MAX_ENTREGABLES && (
                <Boton
                  type="button"
                  variante="secundario"
                  className="mt-2 px-3 py-1.5"
                  onClick={() => onCambio({ entregables: [...entregables, { id: nuevoIdCorto("d"), nombre: "", descripcion: "" }] })}
                >
                  + {ti.agregarEntregable}
                </Boton>
              )}
            </div>
          )}

          {/* Rúbrica de la etapa: prompt para la IA, propuesta y aceptación o cambios. */}
          <section className="rounded-xl bg-violet-50 p-4 ring-1 ring-violet-200" aria-label={te.rubrica}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-violet-950">📋 {te.rubrica}</h3>
                <p className="text-xs text-violet-900">{te.rubricaAyuda}</p>
              </div>
              {enlaceRubrica && (
                <Link href={enlaceRubrica} className="text-xs font-semibold text-tinta-700 underline-offset-2 hover:underline">
                  {te.ajustarDetalle}
                </Link>
              )}
            </div>
            <label className="mt-3 block text-xs font-medium text-slate-700">
              {te.prompt}
              <TextoAjustable minFilas={3} value={e.promptRubrica ?? ""} onChange={(ev) => onCambio({ promptRubrica: ev.target.value })} className={`${campo} bg-white`} placeholder={te.ejemploPrompt} />
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Boton type="button" onClick={() => generar(false)} disabled={generando}>
                {generando ? te.generando : te.generar}
              </Boton>
              <span className="text-xs text-violet-900">{tp.sinCreditos}</span>
            </div>
            {errorIA && <p className="mt-2 rounded-lg bg-error-suave p-2 text-sm text-error">{errorIA}</p>}

            {propuesta ? (
              <div className="mt-4 space-y-2">
                <p className="text-sm font-semibold text-slate-900">✨ {te.propuesta}</p>
                <TablaRubrica criterios={propuesta} niveles={niveles} />
                <div className="flex flex-wrap gap-2">
                  <Boton
                    type="button"
                    onClick={() => {
                      onAceptarRubrica(propuesta, niveles);
                      setPropuesta(null);
                    }}
                  >
                    {te.aceptar}
                  </Boton>
                  <Boton type="button" variante="secundario" onClick={() => setCambiosAbiertos((x) => !x)} aria-expanded={cambiosAbiertos}>
                    {te.pedirCambios}
                  </Boton>
                  <Boton type="button" variante="fantasma" onClick={() => (setPropuesta(null), setCambiosAbiertos(false))}>
                    {te.descartar}
                  </Boton>
                </div>
              </div>
            ) : e.criterios.length > 0 ? (
              <div className="mt-4 space-y-2">
                <p className={`text-sm font-semibold ${rubricaLista ? "text-acierto" : "text-aviso"}`}>{rubricaLista ? te.aceptada : `⚠ ${t.altaProyecto.rubrica.pendiente}`}</p>
                <TablaRubrica criterios={e.criterios} niveles={niveles} />
                <Boton type="button" variante="secundario" onClick={() => setCambiosAbiertos((x) => !x)} aria-expanded={cambiosAbiertos}>
                  {te.pedirCambios}
                </Boton>
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-500 italic">{te.sinRubrica}</p>
            )}
            {cambiosAbiertos && (
              <div className="mt-3 rounded-lg bg-white p-3 ring-1 ring-violet-200">
                <label className="block text-xs font-medium text-slate-700">
                  {te.cambios}
                  <TextoAjustable minFilas={2} value={cambios} onChange={(ev) => setCambios(ev.target.value)} className={campo} placeholder={te.ejemploCambios} />
                </label>
                <Boton type="button" className="mt-2" onClick={() => generar(true)} disabled={generando || !cambios.trim()}>
                  {generando ? te.generando : te.regenerar}
                </Boton>
              </div>
            )}
          </section>

          {/* Evaluadores de la etapa */}
          <section className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200" aria-label={te.evaluadores}>
            <h3 className="text-sm font-semibold text-slate-900">👩‍🏫 {te.evaluadores}</h3>
            <p className="text-xs text-slate-500">{te.evaluadoresAyuda}</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {evaluadores.map((x, k) => {
                const marcado = efectivos.some((y) => y.id === x.id);
                return (
                  <li key={x.id}>
                    <label
                      className={`flex cursor-pointer items-center gap-2 rounded-full py-1 pr-3 pl-2 text-sm ring-1 transition ${
                        marcado ? "bg-tinta-50 text-tinta-800 ring-tinta-300" : "bg-white text-slate-600 ring-slate-200"
                      }`}
                      title={k === 0 ? tm.tu : x.correo}
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-tinta-600"
                        checked={marcado}
                        onChange={() => {
                          const ids = marcado ? efectivos.filter((y) => y.id !== x.id).map((y) => y.id) : evaluadores.filter((y) => y.id === x.id || efectivos.some((z) => z.id === y.id)).map((y) => y.id);
                          if (ids.length === 0) {
                            setErrorEvaluador(te.minimoEvaluador);
                            return;
                          }
                          setErrorEvaluador("");
                          onEvaluadores(ids);
                        }}
                      />
                      <span className="font-medium">{x.nombre}</span>
                      {k === 0 && <span className="text-xs text-slate-500">({tm.tu})</span>}
                    </label>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
              <label className="block min-w-0 flex-1 text-xs font-medium text-slate-600">
                {tm.correo}
                <input type="email" value={correo} onChange={(ev) => setCorreo(ev.target.value)} className={`${campo} bg-white`} placeholder="profesor@escuela.edu.mx" />
              </label>
              <Boton type="button" variante="secundario" onClick={invitar} disabled={invitando || !correo.includes("@")}>
                + {tm.invitar}
              </Boton>
            </div>
            {errorEvaluador && <p className="mt-2 rounded-lg bg-error-suave p-2 text-sm text-error">{errorEvaluador}</p>}
          </section>
        </div>
      )}
    </article>
  );
}

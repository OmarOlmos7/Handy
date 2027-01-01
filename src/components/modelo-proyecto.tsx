"use client";

// Paso A de la ruta del proyecto (profesor del curso), también en "Nuevo proyecto": información
// general (curso, título, contexto, objetivo, competencias), el número de etapas y de equipos con
// botones basculantes, la ponderación y las etapas plegables (datos, fechas, entregables, rúbrica
// con prompt para la IA y evaluadores de cada etapa). Los equipos se arman en el paso C.
// Sin proyecto todavía (Nuevo proyecto), se crea al guardar o al pedir algo que lo necesite.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { borrarProyecto, crearProyecto, guardarModelo, invitarEvaluador } from "@/app/acciones-proyecto";
import { formato } from "@/lib/i18n/idiomas";
import {
  MAX_EQUIPOS,
  MAX_ETAPAS,
  ajustarNumeroEquipos,
  ajustarNumeroEtapas,
  nuevoIdCorto,
  renombrarPorOmision,
  repartirCien,
  revisarModelo,
  sumaPesos,
  tipoEtapaPorOrden,
  valoresTipoEtapa,
} from "@/lib/proyectos";
import type { CriterioProyecto, EquipoProyecto, EtapaProyecto, NivelProyecto } from "@/lib/tipos";
import { CantidadBasculante } from "./cantidad-basculante";
import { COLORES_ETAPA, EtapaPlegable, type Evaluador } from "./etapa-proyecto";
import { useTextos } from "./proveedor-textos";
import { TextoAjustable } from "./texto-ajustable";
import { Boton, campo } from "./ui";

export interface CursoParaProyecto {
  id: string;
  materia: string;
  nombre: string;
}

export function ModeloProyecto({
  proyectoId: idInicial,
  inicial,
  evaluadoresIniciales,
  grupoId,
  cursos = [],
  cursoFijo = false,
  idioma,
  entregas = {},
}: {
  /** Sin id: alta de un proyecto nuevo. */
  proyectoId?: string;
  inicial: { titulo: string; descripcion: string; objetivo?: string; competencias?: string[]; etapas: EtapaProyecto[]; equipos: EquipoProyecto[] };
  /** El dueño primero. */
  evaluadoresIniciales: Evaluador[];
  /** Curso del proyecto (o el que llega elegido en el alta). */
  grupoId: string;
  /** Alta: cursos del profesor para elegir. */
  cursos?: CursoParaProyecto[];
  /** Alta desde un curso: el curso no se cambia. */
  cursoFijo?: boolean;
  /** Alta: idioma del proyecto (rúbricas y textos de la IA). */
  idioma?: string;
  /** Entregas por etapa (equipos o alumnos que ya subieron evidencia). */
  entregas?: Record<string, { entregadas: number; total: number; porEquipo: boolean; porcentaje: number }>;
}) {
  const { t } = useTextos();
  const tp = t.proyecto;
  const tm = tp.modelo;
  const ti = t.altaProyecto.info;
  const ta = t.altaProyecto.alta;
  const te = t.altaProyecto.etapas;
  const tq = t.altaProyecto.equipos;
  const router = useRouter();
  const [proyectoId, setProyectoId] = useState(idInicial);
  const [curso, setCurso] = useState(grupoId);
  const [titulo, setTitulo] = useState(inicial.titulo);
  const [descripcion, setDescripcion] = useState(inicial.descripcion);
  const [objetivo, setObjetivo] = useState(inicial.objetivo ?? "");
  const [competencias, setCompetencias] = useState((inicial.competencias ?? []).join("\n"));
  const [etapas, setEtapas] = useState<EtapaProyecto[]>(inicial.etapas);
  const [equipos, setEquipos] = useState<EquipoProyecto[]>(inicial.equipos);
  const [evaluadores, setEvaluadores] = useState<Evaluador[]>(evaluadoresIniciales);
  // Las etapas empiezan compactas: se abren una por una o con "Expandir todas".
  const [abiertas, setAbiertas] = useState<Set<string>>(() => new Set());
  const [estado, setEstado] = useState<"listo" | "guardando" | "guardado" | "error">("listo");
  const [mensaje, setMensaje] = useState("");
  const [pendiente, iniciar] = useTransition();
  const idsIniciales = new Set(inicial.etapas.map((e) => e.id));

  const cambiado = () => estado !== "listo" && setEstado("listo");
  const cambiarEtapa = (id: string, cambio: Partial<EtapaProyecto>) => {
    setEtapas((xs) => xs.map((e) => (e.id === id ? { ...e, ...cambio } : e)));
    cambiado();
  };
  const nuevaEtapa = (i: number): EtapaProyecto => {
    const tipo = tipoEtapaPorOrden(i);
    return { id: nuevoIdCorto("e"), nombre: "", tipo, instrucciones: "", peso: 0, ...valoresTipoEtapa(tipo), criterios: [] };
  };
  const mover = (i: number, d: -1 | 1) => {
    setEtapas((xs) => {
      const j = i + d;
      if (j < 0 || j >= xs.length) return xs;
      const ys = [...xs];
      [ys[i], ys[j]] = [ys[j], ys[i]];
      return ys;
    });
    cambiado();
  };
  const numeroEtapas = (n: number) => {
    if (n === etapas.length) return;
    const quitadas = etapas.slice(n);
    if (quitadas.some((e) => idsIniciales.has(e.id) || e.criterios.length > 0 || e.instrucciones.trim()) && !confirm(te.confirmarMenos)) return;
    // Etapa inicial, Etapa 1, Etapa 2… Entrega final (los nombres que escribió el profesor se conservan).
    setEtapas(renombrarPorOmision(ajustarNumeroEtapas(etapas, n, nuevaEtapa), { inicial: te.etapaInicial, n: te.etapaN, final: te.entregaFinal }, Object.values(tp.tipos)));
    cambiado();
  };
  const numeroEquipos = (n: number) => {
    if (n === equipos.length) return;
    if (equipos.slice(n).some((q) => q.matriculas.length > 0) && !confirm(tq.confirmarMenos)) return;
    setEquipos(ajustarNumeroEquipos(equipos, n, (i) => formato(tm.equipoN, { n: i + 1 })));
    cambiado();
  };
  const repartirPesos = () => {
    const p = repartirCien(etapas.map(() => 1));
    setEtapas((xs) => xs.map((e, i) => ({ ...e, peso: p[i] })));
    cambiado();
  };

  const datos = (lista: EtapaProyecto[] = etapas) => ({ titulo, descripcion, objetivo, competencias: competencias.split("\n"), etapas: lista, equipos });

  /** Guarda (o crea) el proyecto. Devuelve su id, o undefined si no se pudo. */
  async function guardarAhora(lista: EtapaProyecto[] = etapas): Promise<string | undefined> {
    setEstado("guardando");
    setMensaje("");
    const r = proyectoId
      ? await guardarModelo(proyectoId, datos(lista)).catch(() => ({ error: "general" as const }))
      : await crearProyecto({ ...datos(lista), grupoId: curso, idioma }).catch(() => ({ error: "general" as const }));
    if (!("ok" in r)) {
      setEstado("error");
      setMensaje(tp.errores[r.error] ?? tp.errores.general);
      return undefined;
    }
    const id = proyectoId ?? ("id" in r ? (r as { id: string }).id : undefined);
    if (!proyectoId && id) {
      // El alta se vuelve el paso A del proyecto sin perder lo que está en pantalla.
      setProyectoId(id);
      window.history.replaceState(null, "", `/profesor/proyectos/${id}/modelo`);
    }
    setEstado("guardado");
    return id;
  }

  function guardar() {
    iniciar(async () => {
      const nuevo = !proyectoId;
      const id = await guardarAhora();
      if (!id) return;
      if (nuevo) router.push(`/profesor/proyectos/${id}/modelo`);
      else router.refresh();
    });
  }

  async function generarRubrica(e: EtapaProyecto, niveles: NivelProyecto[], indicaciones: string): Promise<CriterioProyecto[]> {
    const id = proyectoId ?? (await guardarAhora());
    if (!id) throw new Error(mensaje || ta.guardaPrimero);
    const r = await fetch(`/api/proyectos/${id}/rubrica`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titulo, descripcion, etapa: e, niveles, indicaciones, criterios: "", evidencias: (e.entregables ?? []).map((d) => d.nombre).filter(Boolean).join(", ") }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !Array.isArray(j.criterios)) throw new Error(j.error || tm.noSeGenero);
    return j.criterios;
  }

  async function aceptarRubrica(etapaId: string, criterios: CriterioProyecto[], niveles: NivelProyecto[]) {
    const lista = etapas.map((e) => (e.id === etapaId ? { ...e, criterios, niveles } : e));
    setEtapas(lista);
    await guardarAhora(lista);
  }

  async function invitar(etapaId: string, correo: string): Promise<string | undefined> {
    const id = proyectoId ?? (await guardarAhora());
    if (!id) return ta.guardaPrimero;
    const r = await invitarEvaluador(id, correo).catch(() => ({ error: "general" as const }));
    if (!("ok" in r)) return tp.errores[r.error] ?? tp.errores.general;
    const antes = evaluadores.map((x) => x.id);
    setEvaluadores((xs) => [...xs, r.evaluador]);
    // El invitado evalúa esta etapa; las demás conservan a quienes ya tenían.
    const lista = etapas.map((e) => {
      const actuales = e.evaluadores?.length ? e.evaluadores : antes;
      return e.id === etapaId ? { ...e, evaluadores: [...actuales, r.evaluador.id] } : { ...e, evaluadores: actuales };
    });
    setEtapas(lista);
    await guardarAhora(lista);
    return undefined;
  }

  const suma = sumaPesos(etapas);
  // La rúbrica se revisa en su propio paso (B); aquí, lo de la información general.
  const revision = revisarModelo({ titulo, etapas, equipos });
  const problema = revision === "sinCriterios" || revision === "porcentajes" ? undefined : revision;
  const aviso = problema ? tp.errores[problema] : !objetivo.trim() ? ti.faltaObjetivo : etapas.some((e) => !e.fecha) ? ti.faltanFechas : undefined;
  const cursoActual = cursos.find((c) => c.id === curso);
  const todasAbiertas = etapas.every((e) => abiertas.has(e.id));

  return (
    <div className="space-y-6 pb-24">
      <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-base font-semibold text-slate-900">{tm.titulo}</h2>
        <p className="mt-1 text-sm text-slate-600">{tm.ayuda}</p>
        <div className="mt-4 grid gap-4">
          {!proyectoId && cursos.length > 0 && (
            <label className="block text-sm font-medium text-slate-700">
              {ta.curso}
              {cursoFijo ? (
                <span className={`${campo.replace("bg-white", "bg-slate-50")} flex items-center gap-2 text-slate-800`} aria-readonly="true">
                  <span aria-hidden>🔒</span>
                  {cursoActual?.materia} · {cursoActual?.nombre}
                </span>
              ) : (
                <select value={curso} onChange={(e) => setCurso(e.target.value)} className={campo}>
                  {cursos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.materia} · {c.nombre}
                    </option>
                  ))}
                </select>
              )}
            </label>
          )}
          <label className="block text-sm font-medium text-slate-700">
            {tm.tituloProyecto}
            <input value={titulo} onChange={(e) => (setTitulo(e.target.value), cambiado())} maxLength={140} required className={campo} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            {ti.contexto}
            <TextoAjustable minFilas={3} value={descripcion} onChange={(e) => (setDescripcion(e.target.value), cambiado())} className={campo} placeholder={ti.ejemploContexto} />
            <span className="mt-1 block text-xs font-normal text-slate-500">{ti.contextoAyuda}</span>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            {ti.objetivo}
            <TextoAjustable minFilas={2} value={objetivo} onChange={(e) => (setObjetivo(e.target.value), cambiado())} className={campo} placeholder={ti.ejemploObjetivo} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            {ti.competencias}
            <TextoAjustable minFilas={3} value={competencias} onChange={(e) => (setCompetencias(e.target.value), cambiado())} className={campo} placeholder={ti.ejemploCompetencias} />
            <span className="mt-1 block text-xs font-normal text-slate-500">{ti.competenciasAyuda}</span>
          </label>

          {/* Proyecto con evaluación por etapas: cuántas etapas (1-5 o "+") y, a su derecha, cuántos equipos (2-6 o "+"). */}
          <div className="flex flex-col gap-4 rounded-xl bg-tinta-50 p-4 ring-2 ring-tinta-500 sm:flex-row sm:items-start">
            <span className="text-3xl" aria-hidden>
              🛠️
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-900">{tp.modoTitulo}</p>
              <p className="mt-1 text-sm text-slate-600">{tp.modoTexto}</p>
              <div className="mt-3 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                <CantidadBasculante
                  etiqueta={te.cuantas}
                  opciones={[1, 2, 3, 4, 5]}
                  valor={etapas.length}
                  onCambio={numeroEtapas}
                  maximo={MAX_ETAPAS}
                  textoOtro={te.otra}
                  preguntaOtro={te.cuantasOtra}
                  textoMaximo={formato(te.maximo, { n: MAX_ETAPAS })}
                  ayuda={te.cuantasAyuda}
                />
                <CantidadBasculante
                  etiqueta={`👥 ${tq.cuantos}`}
                  opciones={[2, 3, 4, 5, 6]}
                  valor={equipos.length}
                  onCambio={numeroEquipos}
                  maximo={MAX_EQUIPOS}
                  textoOtro={tq.otro}
                  preguntaOtro={tq.cuantosOtro}
                  textoMaximo={formato(te.maximo, { n: MAX_EQUIPOS })}
                  ayuda={equipos.length ? tq.ayuda : tq.sinEquipos}
                />
              </div>
              {equipos.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {equipos.map((q) => (
                    <li key={q.id} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
                      👥 {q.nombre}
                      {q.matriculas.length > 0 && <span className="text-slate-400"> · {q.matriculas.length}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Ponderación: barra con el peso de cada etapa en la calificación final. */}
      <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200" aria-labelledby="ponderacion">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="ponderacion" className="text-base font-semibold text-slate-900">
            ⚖️ {tm.ponderacion}
          </h2>
          <Boton type="button" variante="secundario" className="px-3 py-1.5" onClick={repartirPesos} disabled={!etapas.length}>
            {tm.repartirIgual}
          </Boton>
        </div>
        {/* Barras proporcionales a su %: 100 % es todo el ancho. Debajo de cada una, su nombre y su % editable. */}
        <div className="mt-3 overflow-x-auto pb-1">
          <div className="flex w-full min-w-max gap-0 sm:min-w-0">
            {etapas.map((e, i) => {
              const ancho = (Math.max(0, e.peso) / Math.max(100, suma)) * 100;
              return (
                <div key={e.id} className="min-w-[5.5rem] shrink-0 px-0.5" style={{ width: `${ancho}%` }}>
                  <div
                    className={`${COLORES_ETAPA[i % COLORES_ETAPA.length]} flex h-8 items-center justify-center overflow-hidden rounded-md text-xs font-semibold whitespace-nowrap text-white`}
                    title={`${e.nombre}: ${e.peso} %`}
                  >
                    {i + 1}
                  </div>
                  <p className="mt-1 truncate text-center text-xs font-medium text-slate-700" title={e.nombre}>
                    {e.nombre.trim() || formato(tm.etapa, { n: i + 1 })}
                  </p>
                  <label className="mt-1 flex items-center justify-center gap-1 text-xs text-slate-500">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={e.peso}
                      aria-label={formato(te.pesoEtapa, { nombre: e.nombre })}
                      onChange={(ev) => cambiarEtapa(e.id, { peso: Math.max(0, Math.min(100, Number(ev.target.value) || 0)) })}
                      className="w-14 rounded-md border border-slate-300 px-1.5 py-0.5 text-center text-sm text-slate-900"
                    />
                    %
                  </label>
                </div>
              );
            })}
            {suma < 100 && <div className="h-8 grow rounded-md border-2 border-dashed border-slate-200" style={{ width: `${100 - suma}%` }} aria-hidden />}
          </div>
        </div>
        <p className={`mt-2 text-sm font-medium ${Math.abs(suma - 100) < 0.05 ? "text-acierto" : "text-aviso"}`}>{formato(tm.ponderacionAyuda, { s: suma })}</p>
      </section>

      <section aria-labelledby="etapas" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="etapas" className="text-base font-semibold text-slate-900">
              🧭 {tm.etapas}
            </h2>
            <p className="text-sm text-slate-600">{tm.etapasAyuda}</p>
          </div>
          <Boton type="button" variante="fantasma" className="px-3 py-1.5" onClick={() => setAbiertas(todasAbiertas ? new Set() : new Set(etapas.map((e) => e.id)))}>
            {todasAbiertas ? te.colapsarTodas : te.expandirTodas}
          </Boton>
        </div>
        {etapas.map((e, i) => (
          <EtapaPlegable
            key={e.id}
            etapa={e}
            indice={i}
            total={etapas.length}
            abierta={abiertas.has(e.id)}
            onAlternar={() =>
              setAbiertas((s) => {
                const n = new Set(s);
                if (n.has(e.id)) n.delete(e.id);
                else n.add(e.id);
                return n;
              })
            }
            onCambio={(c) => cambiarEtapa(e.id, c)}
            onMover={(d) => mover(i, d)}
            onQuitar={() => {
              if (!confirm(tm.confirmarQuitar)) return;
              setEtapas((xs) => xs.filter((x) => x.id !== e.id));
              cambiado();
            }}
            evaluadores={evaluadores}
            onEvaluadores={(ids) => cambiarEtapa(e.id, { evaluadores: ids.length === evaluadores.length ? undefined : ids })}
            onInvitar={(correo) => invitar(e.id, correo)}
            onAceptarRubrica={(c, n) => aceptarRubrica(e.id, c, n)}
            generarRubrica={generarRubrica}
            entregas={entregas[e.id]}
            enlaceRubrica={proyectoId && idsIniciales.has(e.id) ? `/profesor/proyectos/${proyectoId}/rubrica?etapa=${e.id}` : undefined}
          />
        ))}
      </section>

      {proyectoId && (
        <div className="flex justify-start">
          <Boton
            type="button"
            variante="fantasma"
            className="text-error hover:bg-error-suave"
            onClick={async () => {
              if (!confirm(tm.confirmarBorrar)) return;
              const r = await borrarProyecto(proyectoId);
              if ("ok" in r) router.push(`/profesor/grupos/${curso}`);
            }}
          >
            {tm.borrar}
          </Boton>
        </div>
      )}

      {/* Barra fija para guardar, con el aviso de lo que falta. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-end gap-3">
          <p className="mr-auto text-sm" role="status">
            {estado === "error" ? (
              <span className="text-error">{mensaje}</span>
            ) : estado === "guardado" ? (
              <span className="text-acierto">✓ {tm.guardado}</span>
            ) : aviso ? (
              <span className="text-aviso">⚠ {aviso}</span>
            ) : null}
          </p>
          <Boton type="button" onClick={guardar} disabled={pendiente || estado === "guardando" || !titulo.trim()}>
            {estado === "guardando" ? (proyectoId ? tm.guardando : ta.creando) : proyectoId ? tm.guardar : ta.crear}
          </Boton>
          {estado === "guardado" && proyectoId && (
            <Link href={`/profesor/proyectos/${proyectoId}/rubrica`} className="rounded-lg bg-tinta-50 px-3 py-2 text-sm font-semibold text-tinta-700 hover:bg-tinta-100">
              {formato(t.altaProyecto.flujo.siguiente, { paso: `B. ${t.altaProyecto.flujo.pasos.rubrica[0]}` })}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

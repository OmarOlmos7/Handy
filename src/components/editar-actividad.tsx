"use client";

import { ChipsTipo } from "./chips-tipo";
import { leerFechas } from "@/lib/periodo";
import { FechasActividad } from "./fechas-actividad";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { modificarActividad } from "@/app/acciones";
import type { EsfuerzoIA, EstiloCorreccion, MotorIA, TemarioActividad, TipoReactivo } from "@/lib/tipos";
import { LARGO_ETIQUETA } from "@/lib/etiquetas";
import { SelectorTemario, type AsignaturaParaAlta } from "./selector-temario";
import { IDIOMAS, NOMBRE_IDIOMA, formato, type Idioma } from "@/lib/i18n/idiomas";
import { OpcionEstilo, OpcionSolucion } from "./opcion-solucion";
import { useTextos } from "./proveedor-textos";
import { Boton, BotonLink, campo } from "./ui";
import { Basculante } from "./basculante";
import { Interruptor } from "./interruptor";
import { CampoInstruccionesActividad, OpcionModalidad, OpcionesEntrega, SubmenuTiposQuiz, type Modalidad } from "./opciones-alta";
import { esEtiquetaEntrega, esEtiquetaQuiz, type TipoQuiz } from "@/lib/alta-reactivos";
import { MAX_MINUTOS, intentosPosibles } from "@/lib/intentos";
import type { TipoVersiones } from "@/lib/tipos";
import { letraVersion } from "@/lib/versiones";

interface ReactivoEditable {
  numero: number;
  tipo: TipoReactivo;
  enunciado: string;
  tema: string;
  puntos: number;
  opciones?: string[];
}

/** Formulario para modificar una actividad ya creada. */
export function EditarActividad({
  id,
  recibidas,
  escaneada = false,
  tiposSugeridos = [],
  asignaturas = [],
  materia,
  asignaturaCurso,
  noCambia,
  inicial,
}: {
  id: string;
  /** Entregas que ya llegaron: se avisa que la hoja impresa ya está en manos de los alumnos. */
  recibidas: number;
  /** Actividad hecha con un escaneo: al cambiar el texto, el PDF se reemplaza por una hoja nueva. */
  escaneada?: boolean;
  /** Tipos de actividad que ya usa el curso y los de siempre, para elegir uno. */
  tiposSugeridos?: string[];
  /** Asignaturas del profesor, para cambiar la unidad y los temas. */
  asignaturas?: AsignaturaParaAlta[];
  materia?: string;
  /** Asignatura enlazada al curso ("" = ninguna). */
  asignaturaCurso?: string;
  /** Lo que no se cambia al reeditar (formato, cómo se creó y curso), ya escrito. */
  noCambia: string;
  inicial: {
    titulo: string;
    fecha: string;
    visibleDesde: string;
    envioDesde: string;
    envioHasta: string;
    resultadosDesde: string;
    escala: 10 | 100;
    sinPuntaje: boolean;
    sinSolucion: boolean;
    estiloCorreccion: EstiloCorreccion;
    idioma?: Idioma;
    instruccionesAlumno?: string[];
    etiqueta: string;
    temario?: TemarioActividad;
    motor: MotorIA;
    esfuerzo: EsfuerzoIA;
    reactivos: ReactivoEditable[];
    /** Opciones del alta que también se editan. */
    origenIA?: boolean;
    plataforma?: boolean;
    contenido?: boolean;
    prompt?: string;
    tiposReactivo?: TipoQuiz[];
    archivosCalifica?: "ia" | "profesor";
    instruccionesActividad?: string;
    permite?: { archivo: boolean; foto: boolean };
    modalidad?: Modalidad;
    tiempo?: number;
    intentos?: number;
    versiones?: number;
    tipoVersiones?: TipoVersiones;
  };
}) {
  const router = useRouter();
  const { t } = useTextos();
  const te = t.profesor.editarActividad;
  const tn = t.profesor.nuevaActividad;
  const nombreTipo: Record<string, string> = t.profesor.tipos;
  const [sinSolucion, setSinSolucion] = useState(inicial.sinSolucion);
  const [estilo, setEstilo] = useState(inicial.estiloCorreccion);
  const [reactivos, setReactivos] = useState(inicial.reactivos);
  const [etiqueta, setEtiqueta] = useState(inicial.etiqueta);
  // Con entregas, los alumnos ya contestaron sobre el texto: enunciados, opciones e instrucciones quedan fijos.
  const fijo = recibidas > 0;
  const [error, setError] = useState("");
  const [guardando, iniciar] = useTransition();
  const [aviso, setAviso] = useState("");
  // Opciones del alta (las mismas de "Nueva actividad").
  const ta = t.altaReactivos;
  const [modalidad, setModalidad] = useState<Modalidad>(inicial.modalidad ?? "individual");
  const [tiposQuiz, setTiposQuiz] = useState<TipoQuiz[]>(inicial.tiposReactivo ?? []);
  const [archivosCalifica, setArchivosCalifica] = useState<"ia" | "profesor">(inicial.archivosCalifica ?? "ia");
  const [permiteArchivo, setPermiteArchivo] = useState(inicial.permite?.archivo ?? true);
  const [permiteFoto, setPermiteFoto] = useState(inicial.permite?.foto ?? true);
  const [prompt, setPrompt] = useState(inicial.prompt ?? "");
  const [tiempo, setTiempo] = useState(inicial.tiempo ?? 0);
  const [intentos, setIntentos] = useState(inicial.intentos ?? 1);
  const [versiones, setVersiones] = useState(inicial.versiones ?? 1);
  const [tipoVersiones, setTipoVersiones] = useState<TipoVersiones>(inicial.tipoVersiones ?? "valores");
  // Cada intento es una versión distinta: no más intentos que versiones (las que quedarán).
  const versionesFinales = sinSolucion ? 1 : versiones;
  const maxIntentos = intentosPosibles(versionesFinales);
  const intentosElegidos = Math.min(intentos, maxIntentos);
  // Manuscrita: intentos solo con versiones (cada intento es otra hoja).
  const conIntentos = inicial.plataforma || versionesFinales > 1;
  // Volver a generar la hoja con IA: se enciende solo al cambiar el prompt o los tipos de reactivo.
  const [regenerar, setRegenerar] = useState(false);
  const puedeRegenerar = Boolean(inicial.origenIA) && !fijo;
  const esQuiz = !inicial.contenido && esEtiquetaQuiz(etiqueta);
  const esEntrega = !inicial.contenido && esEtiquetaEntrega(etiqueta);
  const cambiarTipos = (tipos: TipoQuiz[]) => {
    setTiposQuiz(tipos);
    if (puedeRegenerar && prompt.trim().length >= 10) setRegenerar(true);
  };

  const cambiar = (numero: number, cambio: Partial<ReactivoEditable>) =>
    setReactivos((rs) => rs.map((r) => (r.numero === numero ? { ...r, ...cambio } : r)));

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setError("");
    // Revisa el orden de las fechas aquí: en producción el mensaje de un error del servidor no llega.
    try {
      leerFechas({
        visibleDesde: String(d.get("visibleDesde") ?? ""),
        envioDesde: String(d.get("envioDesde") ?? ""),
        envioHasta: String(d.get("envioHasta") ?? ""),
        resultadosDesde: String(d.get("resultadosDesde") ?? ""),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return;
    }
    iniciar(async () => {
      try {
        await modificarActividad(id, {
          titulo: String(d.get("titulo") ?? ""),
          fecha: String(d.get("fecha") ?? ""),
          visibleDesde: String(d.get("visibleDesde") ?? ""),
          envioDesde: String(d.get("envioDesde") ?? ""),
          envioHasta: String(d.get("envioHasta") ?? ""),
          resultadosDesde: String(d.get("resultadosDesde") ?? ""),
          escala: d.get("escala") === "10" ? 10 : 100,
          sinPuntaje: d.get("escala") === "sin",
          sinSolucion,
          estiloCorreccion: estilo,
          idioma: String(d.get("idioma") ?? ""),
          instruccionesAlumno: inicial.instruccionesAlumno && !fijo ? String(d.get("instrucciones") ?? "").split("\n") : undefined,
          etiqueta,
          // Sin asignaturas no hay selector de temario: se deja el que tenía.
          temario: d.has("temario") ? String(d.get("temario") ?? "") : undefined,
          motor: String(d.get("motor") ?? ""),
          esfuerzo: String(d.get("esfuerzo") ?? ""),
          reactivos,
          prompt: inicial.origenIA ? prompt : undefined,
          instruccionesActividad: inicial.origenIA ? String(d.get("instruccionesActividad") ?? "") : undefined,
          tiposReactivo: esQuiz ? tiposQuiz : [],
          archivosCalifica,
          permiteArchivo: esEntrega ? permiteArchivo : true,
          permiteFoto: esEntrega ? permiteFoto : true,
          modalidad,
          tiempoMinutos: inicial.plataforma ? tiempo : undefined,
          intentos: inicial.origenIA && conIntentos ? intentosElegidos : undefined,
        });
        // Con el prompt guardado, la IA arma la hoja de nuevo (la anterior queda para deshacer).
        if (regenerar && puedeRegenerar) {
          setAviso(ta.editar.regenerando);
          const r = await fetch(`/api/actividades/${id}/regenerar`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ versiones: sinSolucion ? 1 : versiones, tipoVersiones }),
          });
          const j = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(j.error ?? te.noSeGuardo);
        }
        router.push(`/profesor/actividades/${id}/hoja`);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : te.noSeGuardo);
      }
    });
  }

  return (
    <form onSubmit={guardar} className="mx-auto max-w-3xl space-y-5">
      <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600 ring-1 ring-slate-200">{noCambia}</p>
      {escaneada && (
        <p className="rounded-lg bg-tinta-50 p-3 text-sm text-tinta-900 ring-1 ring-tinta-200">{te.avisoEscaneada}</p>
      )}
      {recibidas > 0 && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200">
          {formato(te.avisoEntregas, { n: recibidas })}
        </p>
      )}
      <div className="space-y-4 rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <label className="block text-sm font-medium text-slate-700">
          {tn.tituloActividad}
          <input name="titulo" required defaultValue={inicial.titulo} className={campo} />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          {tn.idiomaActividad}
          <select name="idioma" className={campo} defaultValue={inicial.idioma ?? ""}>
            {!inicial.idioma && <option value="">—</option>}
            {IDIOMAS.map((i) => (
              <option key={i} value={i}>
                {NOMBRE_IDIOMA[i]}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs font-normal text-slate-500">{tn.idiomaActividadTexto}</span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">
            {tn.fecha}
            <input name="fecha" type="date" required defaultValue={inicial.fecha} className={campo} />
          </label>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">
            {tn.tipoActividad}
            <input
              value={etiqueta}
              onChange={(e) => setEtiqueta(e.target.value)}
              maxLength={LARGO_ETIQUETA}
              list="tipos-actividad"
              className={campo}
              placeholder={tn.ejemploTipo}
            />
          </label>
          <datalist id="tipos-actividad">
            {tiposSugeridos.map((e) => (
              <option key={e} value={e} />
            ))}
          </datalist>
          <ChipsTipo tipos={tiposSugeridos} valor={etiqueta} onCambiar={setEtiqueta} />
        </div>
        {/* Quiz y Examen: los mismos tipos de reactivo del alta. */}
        {esQuiz && inicial.origenIA && (
          <SubmenuTiposQuiz etiqueta={etiqueta} tipos={tiposQuiz} onTipos={cambiarTipos} califica={archivosCalifica} onCalifica={setArchivosCalifica} />
        )}
        {/* Modalidad: individual o en equipo (fija cuando ya hay entregas). */}
        <div>
          {fijo ? (
            <p className="text-sm text-slate-700">
              <span className="font-medium">{ta.modalidad}:</span> {modalidad === "equipo" ? `👥 ${ta.equipo.opcion}` : `👤 ${ta.individual}`}
              <span className="mt-0.5 block text-xs text-slate-500">{ta.editar.modalidadFija}</span>
            </p>
          ) : (
            <OpcionModalidad valor={modalidad} onCambio={setModalidad} />
          )}
        </div>
        {/* En plataforma: timer e intentos, como en el alta; en manuscrita con versiones, intentos. */}
        {conIntentos && inicial.origenIA && (
          <div className="flex flex-wrap items-start gap-x-6 gap-y-4 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
            {inicial.plataforma && (
            <Basculante
              etiqueta={`⏱️ ${tn.tiempo}`}
              valor={[0, 15, 30, 45, 60].includes(tiempo) ? String(tiempo) : "otro"}
              onCambio={(v) => setTiempo(v === "otro" ? (tiempo && ![15, 30, 45, 60].includes(tiempo) ? tiempo : 90) : Number(v))}
              opciones={[
                { valor: "0", texto: tn.tiempoSin },
                ...["15", "30", "45", "60"].map((n) => ({ valor: n, texto: `${n}′` })),
                { valor: "otro", texto: tn.versionesOtro },
              ]}
              ayuda={tiempo ? formato(tn.tiempoElegido, { n: tiempo }) : tn.tiempoAyuda}
              className="w-fit max-w-full"
            />
            )}
            {inicial.plataforma && tiempo > 0 && ![15, 30, 45, 60].includes(tiempo) && (
              <label className="flex items-center gap-2 self-center text-xs font-medium text-slate-600">
                {tn.tiempoMinutos}
                <input
                  type="number"
                  min={1}
                  max={MAX_MINUTOS}
                  value={tiempo}
                  onChange={(e) => setTiempo(Math.max(1, Math.min(MAX_MINUTOS, Math.round(Number(e.target.value)) || 1)))}
                  className="w-20 rounded-md border border-slate-300 px-2 py-1 text-sm"
                />
              </label>
            )}
            {!fijo && (
              <Basculante
                etiqueta={`🔁 ${tn.intentos}`}
                valor={String(intentosElegidos)}
                onCambio={(v) => setIntentos(Number(v))}
                opciones={Array.from({ length: maxIntentos }, (_, k) => ({ valor: String(k + 1), texto: String(k + 1) }))}
                ayuda={versionesFinales > 1 ? formato(inicial.plataforma ? tn.intentosVersiones : tn.intentosManuscrita, { n: maxIntentos }) : tn.intentosSinVersiones}
                className="w-fit max-w-full"
              />
            )}
          </div>
        )}
        <SelectorTemario asignaturas={asignaturas} materia={materia} asignaturaCurso={asignaturaCurso} inicial={inicial.temario} />
        {/* Prompt original del alta: se puede cambiar y volver a generar la hoja con IA. */}
        {inicial.origenIA && (
          <div className="space-y-3 rounded-xl bg-tinta-50/60 p-4 ring-1 ring-tinta-200">
            <label className="block text-sm font-bold text-slate-900">
              {ta.editar.promptTitulo}
              <textarea
                rows={7}
                value={prompt}
                readOnly={fijo}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  if (puedeRegenerar && e.target.value.trim().length >= 10) setRegenerar(e.target.value.trim() !== (inicial.prompt ?? "").trim() || regenerar);
                }}
                className={`${campo} font-normal ${fijo ? "bg-slate-50 text-slate-500" : ""}`}
                placeholder={inicial.plataforma ? tn.ejemploPromptPlataforma : tn.ejemploPrompt}
              />
              <span className="mt-1 block text-xs font-normal text-slate-500">{inicial.prompt ? ta.editar.promptAyuda : ta.editar.sinPrompt}</span>
            </label>
            {puedeRegenerar ? (
              <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
                <Interruptor
                  etiqueta={`✨ ${ta.editar.regenerar}`}
                  ayuda={ta.editar.regenerarAyuda}
                  activo={regenerar}
                  onCambio={setRegenerar}
                  deshabilitado={prompt.trim().length < 10}
                  textoSi={ta.encendido}
                  textoNo={ta.apagado}
                />
                {regenerar && !sinSolucion && (
                  <Basculante
                    etiqueta={tn.numeroVersiones}
                    valor={String(Math.min(versiones, 4))}
                    onCambio={(v) => setVersiones(Number(v))}
                    opciones={["1", "2", "3", "4"].map((n) => ({ valor: n, texto: n }))}
                    ayuda={versiones > 1 ? formato(tipoVersiones === "nuevos" ? tn.versionesLetrasNuevos : tn.versionesLetras, { l: Array.from({ length: versiones }, (_, k) => letraVersion(k)).join(", ") }) : tn.versionesAyuda}
                    className="w-fit max-w-[17rem]"
                  />
                )}
                {regenerar && !sinSolucion && versiones > 1 && (
                  <Basculante
                    etiqueta={tn.tipoVersiones}
                    valor={tipoVersiones}
                    onCambio={(v) => setTipoVersiones(v)}
                    opciones={[
                      { valor: "valores", texto: tn.tipoVersionesValores, icono: "🔢", ayuda: tn.tipoVersionesValoresAyuda },
                      { valor: "nuevos", texto: tn.tipoVersionesNuevos, icono: "✨", ayuda: tn.tipoVersionesNuevosAyuda },
                    ]}
                    ayuda={tipoVersiones === "nuevos" ? tn.tipoVersionesNuevosAyuda : tn.tipoVersionesValoresAyuda}
                    className="w-fit max-w-[28rem]"
                  />
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">{ta.editar.regenerarFijo}</p>
            )}
            <CampoInstruccionesActividad inicial={inicial.instruccionesActividad} soloLectura={fijo} />
          </div>
        )}
        {/* Tarea, Actividad y Ensayo: qué puede usar el alumno al entregar. */}
        {esEntrega && <OpcionesEntrega archivo={permiteArchivo} foto={permiteFoto} onArchivo={setPermiteArchivo} onFoto={setPermiteFoto} />}
        <FechasActividad inicial={inicial} />
        <fieldset>
          <legend className="text-sm font-medium text-slate-700">{tn.calificarSobre}</legend>
          <div className="mt-1 inline-flex gap-1 rounded-xl bg-slate-100 p-1">
            {([100, 10, "sin"] as const).map((n) => (
              <label
                key={n}
                className="cursor-pointer rounded-lg px-4 py-1.5 text-sm font-medium text-slate-600 has-[:checked]:bg-white has-[:checked]:text-tinta-700 has-[:checked]:shadow-sm has-[:checked]:ring-1 has-[:checked]:ring-slate-200"
              >
                <input type="radio" name="escala" value={n} defaultChecked={n === (inicial.sinPuntaje ? "sin" : inicial.escala)} className="sr-only" />
                {n === "sin" ? tn.sinPuntos : formato(tn.puntos, { n })}
              </label>
            ))}
          </div>
        </fieldset>
        <OpcionSolucion
          sinSolucion={sinSolucion}
          onCambio={(v) => {
            setSinSolucion(v);
            // Sugerencia: sin solución (producciones escritas) se suele subrayar; se puede cambiar abajo.
            setEstilo(v ? "subrayado" : "margen");
          }}
        />
        <OpcionEstilo estilo={estilo} onCambio={setEstilo} />
        {/* El modelo de evaluación ya no se elige aquí: lo elige la selección adaptativa (o Configuración). */}
        {inicial.instruccionesAlumno && (
          <label className="block text-sm font-medium text-slate-700">
            {te.instrucciones}
            <textarea name="instrucciones" rows={4} readOnly={fijo} defaultValue={inicial.instruccionesAlumno.join("\n")} className={`${campo} ${fijo ? "bg-slate-50 text-slate-500" : ""}`} />
            <span className="mt-1 block text-xs font-normal text-slate-500">{te.instruccionesAyuda}</span>
          </label>
        )}
      </div>

      {reactivos.length > 0 && (
        <div className="space-y-3 rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h2 className="font-semibold">{te.reactivos}</h2>
          <p className="text-xs text-slate-500">{fijo ? te.reactivosAyudaFijo : te.reactivosAyuda}</p>
          {reactivos.map((r) => (
            <div key={r.numero} className="space-y-2 rounded-lg p-4 ring-1 ring-slate-200">
              <p className="text-xs font-medium text-slate-500">
                {formato(te.reactivo, { n: r.numero })} · {nombreTipo[r.tipo]}
              </p>
              <textarea
                aria-label={formato(te.enunciadoDe, { n: r.numero })}
                rows={3}
                value={r.enunciado}
                readOnly={fijo}
                onChange={(e) => cambiar(r.numero, { enunciado: e.target.value })}
                className={`${campo} ${fijo ? "bg-slate-50 text-slate-500" : ""}`}
              />
              {r.opciones && (
                <label className="block text-xs font-medium text-slate-500">
                  {te.opciones}
                  <textarea
                    rows={Math.max(3, r.opciones.length)}
                    value={r.opciones.join("\n")}
                    readOnly={fijo}
                    onChange={(e) => cambiar(r.numero, { opciones: e.target.value.split("\n") })}
                    className={`${campo} ${fijo ? "bg-slate-50 text-slate-500" : ""}`}
                  />
                </label>
              )}
              <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
                <label className="block text-xs font-medium text-slate-500">
                  {te.tema}
                  <input value={r.tema} onChange={(e) => cambiar(r.numero, { tema: e.target.value })} className={campo} />
                </label>
                <label className="block text-xs font-medium text-slate-500">
                  {te.puntos}
                  <input
                    type="number"
                    min={0.25}
                    step={0.25}
                    value={r.puntos}
                    onChange={(e) => cambiar(r.numero, { puntos: Number(e.target.value) })}
                    className={campo}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}

      {guardando && aviso && (
        <p className="rounded-lg bg-tinta-50 p-3 text-sm text-tinta-700" role="status">
          {aviso}
        </p>
      )}
      {error && <p className="rounded-lg bg-error-suave p-3 text-sm text-error">{error}</p>}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <BotonLink href={`/profesor/actividades/${id}/hoja`} variante="secundario">
          {te.cancelar}
        </BotonLink>
        <Boton type="submit" disabled={guardando}>
          {guardando ? te.guardando : te.guardar}
        </Boton>
      </div>
    </form>
  );
}

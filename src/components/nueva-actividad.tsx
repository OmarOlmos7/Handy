"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import type { EstiloCorreccion, Grupo, PrecisionIA, UsoModelo } from "@/lib/tipos";
import { MODELOS_PREDETERMINADOS } from "@/lib/configuracion";
import { PrecisionConfigurada } from "./precision-ia";
import { FechasActividad } from "./fechas-actividad";
import { MAX_VERSIONES, letraVersion } from "@/lib/versiones";
import { MAX_INTENTOS, MAX_MINUTOS } from "@/lib/intentos";
import { Basculante } from "./basculante";
import { Boton, BotonLink, campo } from "./ui";
import { LARGO_ETIQUETA } from "@/lib/etiquetas";
import { formato, type Idioma } from "@/lib/i18n/idiomas";
import { useTextos } from "./proveedor-textos";
import { SelectorTemario, type AsignaturaParaAlta } from "./selector-temario";
import { AltaContenido, useErrorArchivos } from "./alta-contenido";
import { BarraTipos } from "./chips-tipo";
import { SelectorIdiomaActividad } from "./selector-idioma-actividad";
import { MAX_ANEXOS, ACEPTA_FOTOS_PDF } from "@/lib/contenido";
import { esEtiquetaContenido, esEtiquetaProyecto } from "@/lib/iconos-tipo";
import { LARGO_INSTRUCCIONES_ACTIVIDAD, TIPOS_QUIZ, esEtiquetaEntrega, esEtiquetaQuiz, type TipoQuiz } from "@/lib/alta-reactivos";
import { Interruptor } from "./interruptor";

type Modo = "ia" | "escaneada";
type Formato = "manuscrita" | "plataforma";

/** Paso 1: crear la actividad con IA o cargarla escaneada. */
export function NuevaActividad({
  grupos,
  hoy,
  grupoInicial,
  modelos = MODELOS_PREDETERMINADOS,
  idiomaInicial = "es",
  paisInicial,
  tipoInicial = "",
  etiquetasCurso = {},
  asignaturas = [],
}: {
  grupos: (Pick<Grupo, "id" | "materia" | "nombre" | "asignaturaId"> & { unidadHoy?: number })[];
  hoy: string;
  grupoInicial?: string;
  /** Modelos de IA de la configuración del profesor (diseño, evaluación manuscrita y en plataforma). */
  modelos?: Record<UsoModelo, PrecisionIA>;
  /** Idioma con el que arranca "Idioma de la actividad" (el oficial del país del profesor). */
  idiomaInicial?: Idioma;
  /** País del profesor, para preseleccionar la variante del idioma (Español de México, de Argentina…). */
  paisInicial?: string;
  /** Tipo con el que arranca. */
  tipoInicial?: string;
  /** Tipos de actividad que ya usa cada curso, para sugerirlos. */
  etiquetasCurso?: Record<string, string[]>;
  /** Asignaturas (syllabus) del profesor para elegir la unidad y los temas. */
  asignaturas?: AsignaturaParaAlta[];
}) {
  const router = useRouter();
  const { t } = useTextos();
  const tn = t.profesor.nuevaActividad;
  const cursoFijo = grupos.some((g) => g.id === grupoInicial);
  const [grupoSel, setGrupoSel] = useState(cursoFijo ? grupoInicial! : (grupos[0]?.id ?? ""));
  const [etiqueta, setEtiqueta] = useState(tipoInicial);
  const [formatoAct, setFormatoAct] = useState<Formato>("manuscrita");
  const [modoElegido, setModo] = useState<Modo>("ia");
  // En plataforma la actividad siempre la arma la IA (los reactivos se contestan en la app).
  const enPlataforma = formatoAct === "plataforma";
  const modo: Modo = enPlataforma ? "ia" : modoElegido;
  const [archivos, setArchivos] = useState<File[]>([]);
  const [sinSolucion, setSinSolucion] = useState(false);
  const [estilo, setEstilo] = useState<EstiloCorreccion>("margen");
  const [escala, setEscala] = useState<"100" | "10" | "sin">("100");
  const [versiones, setVersiones] = useState(1);
  // En plataforma: minutos del timer (0 = sin límite) e intentos del alumno.
  const [tiempo, setTiempo] = useState(0);
  const [intentos, setIntentos] = useState(1);
  const [estado, setEstado] = useState<"listo" | "enviando" | "error">("listo");
  const [mensaje, setMensaje] = useState("");
  // Actividad de contenido (tipo "Contenido"): material anexo, instrucciones y tipo de entrega.
  const tc = t.contenido;
  const esContenido = esEtiquetaContenido(etiqueta) || etiqueta.trim().toLowerCase() === tc.chip.toLowerCase();
  const [anexos, setAnexos] = useState<File[]>([]);
  const [entregaContenido, setEntregaContenido] = useState<"manuscrita" | "digital">("manuscrita");
  const [instruccionesAlumno, setInstruccionesAlumno] = useState("");
  const errorArchivos = useErrorArchivos();
  // Quiz y Examen: tipos de reactivo (vacío = mézclalos) y quién califica los de carga de archivo.
  const ta = t.altaReactivos;
  const [tiposQuiz, setTiposQuiz] = useState<TipoQuiz[]>([]);
  const [archivosCalifica, setArchivosCalifica] = useState<"ia" | "profesor">("ia");
  // Tarea, Actividad y Ensayo: lo que permite la entrega del alumno (ambos encendidos por omisión).
  const [permiteArchivo, setPermiteArchivo] = useState(true);
  const [permiteFoto, setPermiteFoto] = useState(true);
  const formRef = useRef<HTMLFormElement>(null);

  if (grupos.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
        <p className="text-sm text-slate-600">{tn.primeroCurso}</p>
        <BotonLink href="/profesor/grupos/nuevo" className="mt-4">
          {tn.nuevoCurso}
        </BotonLink>
      </div>
    );
  }

  // Primero los tipos que ya usa el curso (y su plan de evaluación), luego los de siempre. Los
  // proyectos no se dan de alta aquí: tienen su propia ruta en "Nuevo proyecto".
  const tiposSugeridos = [...(etiquetasCurso[grupoSel] ?? []), ...t.profesor.etiquetas.sugeridas].filter(
    (e, i, xs) => !esEtiquetaProyecto(e) && xs.findIndex((x) => x.toLowerCase() === e.toLowerCase()) === i,
  );

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    if (esContenido) {
      const problema = errorArchivos(anexos, MAX_ANEXOS) || (instruccionesAlumno.trim() ? "" : tc.errores.instrucciones);
      if (problema) {
        setEstado("error");
        setMensaje(problema);
        return;
      }
      datos.set("modo", "contenido");
      datos.set("formato", entregaContenido === "digital" ? "plataforma" : "manuscrita");
      datos.set("entregaContenido", entregaContenido);
      datos.set("instruccionesAlumno", instruccionesAlumno);
      datos.set("sinSolucion", sinSolucion ? "1" : "");
      datos.set("estiloCorreccion", estilo);
      datos.set("escala", escala);
      datos.delete("anexos");
      datos.delete("archivos");
      datos.delete("prompt");
      anexos.forEach((f) => datos.append("anexos", f));
      setEstado("enviando");
      setMensaje("");
      try {
        const r = await fetch("/api/actividades/nueva", { method: "POST", body: datos });
        const j = await r.json().catch(() => ({ error: tn.noSeCreo }));
        if (!r.ok) throw new Error(j.error ?? "Error");
        router.push(j.siguiente);
      } catch (err) {
        setEstado("error");
        setMensaje(err instanceof Error ? err.message : tn.noSeCreo);
      }
      return;
    }
    datos.set("modo", modo);
    datos.set("formato", formatoAct);
    if (esQuiz && modo === "ia") {
      datos.set("tiposReactivo", JSON.stringify(tiposQuiz));
      if (tiposQuiz.includes("carga_archivo")) datos.set("archivosCalifica", archivosCalifica);
    }
    if (esEntrega) {
      datos.set("permiteArchivo", permiteArchivo ? "1" : "0");
      datos.set("permiteFoto", permiteFoto ? "1" : "0");
    }
    datos.set("sinSolucion", sinSolucion ? "1" : "");
    datos.delete("solucion");
    datos.set("estiloCorreccion", estilo);
    datos.set("escala", escala);
    datos.delete("archivos");
    if (modo === "escaneada") archivos.forEach((f) => datos.append("archivos", f));
    setEstado("enviando");
    setMensaje("");
    try {
      const r = await fetch("/api/actividades/nueva", { method: "POST", body: datos });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Error");
      router.push(j.siguiente);
    } catch (err) {
      setEstado("error");
      setMensaje(err instanceof Error ? err.message : tn.noSeCreo);
    }
  }

  const tm = t.profesor.modalidad;
  const esQuiz = !esContenido && esEtiquetaQuiz(etiqueta);
  const esEntrega = !esContenido && esEtiquetaEntrega(etiqueta);
  // Chip del submenú de Quiz y Examen (mismo estilo que los tipos de ejercicio del alumno).
  const chip = (activo: boolean, texto: string, onClick: () => void, clave: string) => (
    <button
      key={clave}
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-sm ring-1 transition ${activo ? "bg-tinta-600 text-white ring-tinta-600" : "bg-white text-slate-700 ring-slate-300 hover:ring-slate-400"}`}
    >
      {clave === "carga_archivo" && <span aria-hidden>📎 </span>}
      {texto}
    </button>
  );
  const grupoActual = grupos.find((g) => g.id === grupoSel);
  // Tarjetas compactas para elegir cómo se arma la hoja manuscrita: con IA o escaneada.
  const opcion = (valor: Modo, titulo: string, texto: string, icono: string) => (
    <button
      type="button"
      onClick={() => setModo(valor)}
      aria-pressed={modo === valor}
      className={`flex items-start gap-3 rounded-xl px-4 py-3 text-left ring-2 transition ${
        modo === valor ? "bg-tinta-50 ring-tinta-500" : "bg-white ring-slate-200 hover:ring-slate-300"
      }`}
    >
      <span className="text-2xl" aria-hidden>
        {icono}
      </span>
      <span>
        <span className="block text-sm font-semibold text-slate-900">{titulo}</span>
        <span className="mt-0.5 block text-xs text-slate-600">{texto}</span>
      </span>
    </button>
  );
  // Explicación de un tipo especial (Contenido) debajo de la barra de tipos.
  const modoEspecial = (icono: string, titulo: string, texto: string) => (
    <div className="flex items-start gap-3 rounded-xl bg-tinta-50 p-4 ring-2 ring-tinta-500">
      <span className="text-3xl" aria-hidden>
        {icono}
      </span>
      <span>
        <span className="block font-semibold text-slate-900">{titulo}</span>
        <span className="mt-1 block text-sm text-slate-600">{texto}</span>
      </span>
    </div>
  );

  return (
    <form ref={formRef} onSubmit={enviar} className="mx-auto max-w-4xl">
      <div className="space-y-5 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
        {/* a) Curso y fecha; en la línea siguiente el título; debajo, los temas y la unidad. */}
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_13rem]">
          <label className="block text-sm font-medium text-slate-700">
            {tn.curso}
            {cursoFijo ? (
              // Desde un curso: el curso queda fijo para no dar de alta la actividad en otro por error.
              <>
                <input type="hidden" name="grupo" value={grupoSel} />
                <span className={`${campo.replace("bg-white", "bg-slate-50")} flex items-center gap-2 text-slate-800`} aria-readonly="true">
                  <span aria-hidden>🔒</span>
                  {grupoActual?.materia} · {grupoActual?.nombre}
                </span>
              </>
            ) : (
              <select name="grupo" className={campo} required value={grupoSel} onChange={(e) => setGrupoSel(e.target.value)}>
                {grupos.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.materia} · {g.nombre}
                  </option>
                ))}
              </select>
            )}
          </label>
          <label className="block text-sm font-medium text-slate-700">
            {tn.fecha}
            <input name="fecha" type="date" className={campo} defaultValue={hoy} />
          </label>
        </div>
        <label className="block text-sm font-medium text-slate-700">
          {tn.tituloActividad}
          <input name="titulo" required className={campo} placeholder={tn.ejemploTitulo} />
        </label>
        <SelectorTemario key={grupoSel} asignaturas={asignaturas} materia={grupoActual?.materia} asignaturaCurso={grupoActual?.asignaturaId} unidadSugerida={grupoActual?.unidadHoy} />

        {/* b) y c) Formato de la actividad (basculante) y, a su derecha, el idioma con bandera. */}
        <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
          {!esContenido && (
            <Basculante
              etiqueta={tn.formato}
              valor={formatoAct}
              onCambio={setFormatoAct}
              opciones={[
                { valor: "manuscrita", texto: tn.manuscrita, icono: "✍️", ayuda: tn.manuscritaTexto },
                { valor: "plataforma", texto: tn.plataformaCorto, icono: "📱", ayuda: tn.enPlataformaTexto },
              ]}
              ayuda={enPlataforma ? tn.enPlataformaTexto : tn.manuscritaTexto}
              className="w-fit max-w-[17rem]"
            />
          )}
          {/* Número de versiones (A, B, C…), entre el formato y el idioma; "Otro" para más de 4. */}
          {!esContenido && modo === "ia" && !sinSolucion && (
            <div className="w-fit max-w-[17rem] min-w-0">
              <input type="hidden" name="versiones" value={versiones} />
              <Basculante
                etiqueta={tn.numeroVersiones}
                valor={versiones > 4 ? "otro" : String(versiones)}
                onCambio={(v) => setVersiones(v === "otro" ? Math.max(5, versiones) : Number(v))}
                opciones={[
                  ...["1", "2", "3", "4"].map((n) => ({ valor: n, texto: n })),
                  { valor: "otro", texto: tn.versionesOtro },
                ]}
                ayuda={versiones > 1 ? formato(tn.versionesLetras, { l: Array.from({ length: versiones }, (_, k) => letraVersion(k)).join(", ") }) : tn.versionesAyuda}
              />
              {versiones > 4 && (
                <label className="mt-2 flex items-center gap-2 text-xs font-medium text-slate-600">
                  {tn.versionesCuantas}
                  <input
                    type="number"
                    min={5}
                    max={MAX_VERSIONES}
                    value={versiones}
                    onChange={(e) => setVersiones(Math.max(5, Math.min(MAX_VERSIONES, Math.round(Number(e.target.value)) || 5)))}
                    className="w-16 rounded-md border border-slate-300 px-2 py-1 text-sm"
                  />
                  <span className="text-slate-400">{formato(tn.versionesMaximo, { n: MAX_VERSIONES })}</span>
                </label>
              )}
            </div>
          )}
          <SelectorIdiomaActividad
            etiqueta={tn.idiomaActividad}
            ayuda={tn.idiomaActividadTexto}
            idiomaInicial={idiomaInicial}
            paisInicial={paisInicial}
            className="min-w-[12rem] flex-1"
          />
        </div>

        {/* En plataforma: timer de actividad y número de intentos. */}
        {enPlataforma && !esContenido && (
          <div className="flex flex-wrap items-start gap-x-6 gap-y-4 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <div className="w-fit max-w-full min-w-0">
              <input type="hidden" name="tiempo" value={tiempo} />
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
              />
              {tiempo > 0 && ![15, 30, 45, 60].includes(tiempo) && (
                <label className="mt-2 flex items-center gap-2 text-xs font-medium text-slate-600">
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
            </div>
            <div className="w-fit max-w-full min-w-0">
              <input type="hidden" name="intentos" value={intentos} />
              <Basculante
                etiqueta={`🔁 ${tn.intentos}`}
                valor={String(intentos)}
                onCambio={(v) => setIntentos(Number(v))}
                opciones={Array.from({ length: MAX_INTENTOS }, (_, k) => ({ valor: String(k + 1), texto: String(k + 1) }))}
                ayuda={intentos === 1 ? tn.intentosUno : versiones > 1 ? tn.intentosVersiones : tn.intentosSinVersiones}
              />
            </div>
          </div>
        )}

        {/* d) Tipo de actividad: barra de botones con ícono y "Nueva" al final. */}
        <BarraTipos
          tipos={tiposSugeridos}
          valor={etiqueta}
          onCambiar={setEtiqueta}
          contenido={tc.chip}
          etiqueta={tn.tipoActividad}
          textoNueva={tn.tipoNueva}
          textoAgregar={tn.tipoAgregar}
          textoNuevaPlaceholder={tn.tipoNuevaPlaceholder}
          maximo={LARGO_ETIQUETA}
          ayuda={tn.tipoActividadTexto}
        />

        {/* Quiz y Examen: enseguida, el submenú con los tipos de reactivo (como en el autoestudio del alumno). */}
        {esQuiz && modo === "ia" && (
          <fieldset className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
            <legend className="sr-only">{ta.tiposReactivo}</legend>
            <p className="text-sm font-medium text-slate-700" aria-hidden>
              {ta.tiposReactivo}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {chip(tiposQuiz.length === 0, ta.mezclar, () => setTiposQuiz([]), "mezclar")}
              {TIPOS_QUIZ.map((x) =>
                chip(tiposQuiz.includes(x), ta.tipos[x], () => setTiposQuiz((ts) => (ts.includes(x) ? ts.filter((y) => y !== x) : TIPOS_QUIZ.filter((y) => y === x || ts.includes(y)))), x),
              )}
            </div>
            <p className="mt-2 text-xs text-slate-500">{formato(ta.tiposAyuda, { tipo: etiqueta.trim() })}</p>
            {tiposQuiz.includes("carga_archivo") && (
              <Basculante
                etiqueta={`📎 ${ta.califica}`}
                valor={archivosCalifica}
                onCambio={setArchivosCalifica}
                opciones={[
                  { valor: "ia", texto: ta.calificaIA, icono: "✨" },
                  { valor: "profesor", texto: ta.calificaProfesor, icono: "👩‍🏫" },
                ]}
                ayuda={archivosCalifica === "ia" ? ta.calificaIAAyuda : ta.calificaProfesorAyuda}
                className="mt-4 w-fit max-w-[22rem]"
              />
            )}
          </fieldset>
        )}

        {esContenido ? (
          <>
            {modoEspecial("📎", tc.modoTitulo, tc.modoTexto)}
            <AltaContenido
              anexos={anexos}
              onAnexos={setAnexos}
              entrega={entregaContenido}
              onEntrega={setEntregaContenido}
              instrucciones={instruccionesAlumno}
              onInstrucciones={setInstruccionesAlumno}
              datosIA={() => {
                const d = formRef.current ? new FormData(formRef.current) : new FormData();
                return { titulo: String(d.get("titulo") ?? ""), grupo: grupoSel, idioma: String(d.get("idioma") ?? "") };
              }}
            />
          </>
        ) : (
          <>
            {!enPlataforma && (
              <div className="grid gap-3 sm:grid-cols-2">
                {opcion("ia", tn.conIA, tn.conIATexto, "✨")}
                {opcion("escaneada", tn.escaneada, tn.escaneadaTexto, "📄")}
              </div>
            )}
            {modo === "ia" ? (
              <>
                {/* e) Qué actividad requiere: por ejercicio, su tema, descripción, ponderación y forma de evaluar. */}
                <label className="block text-sm font-bold text-slate-900">
                  {tn.queActividad}
                  <textarea name="prompt" rows={8} required minLength={10} className={`${campo} font-normal`} placeholder={enPlataforma ? tn.ejemploPromptPlataforma : tn.ejemploPrompt} />
                  <span className="mt-1 block text-xs font-normal text-slate-500">
                    <span className="block font-medium text-slate-600">{tn.guiaEjercicios}</span>
                    <span className="mt-1 block">{enPlataforma ? tn.tiposPlataforma : tn.tiposDisponibles}</span>
                    {!enPlataforma && (
                      <span className="mt-1 block">
                        <strong className="font-semibold text-slate-600">{tn.ilustraciones}</strong>
                        {tn.ilustracionesAntes}
                        <em>{tn.derecha}</em>
                        {tn.ilustracionesMedio}
                        <em>{tn.abajo}</em>
                        {tn.ilustracionesDespues}
                      </span>
                    )}
                  </span>
                </label>
                {/* Instrucciones para la actividad: se imprimen después del nombre y la matrícula. */}
                <label className="block text-sm font-bold text-slate-900">
                  {ta.instruccionesTitulo}
                  <textarea
                    name="instruccionesActividad"
                    rows={3}
                    maxLength={LARGO_INSTRUCCIONES_ACTIVIDAD}
                    className={`${campo} font-normal`}
                    placeholder={ta.instruccionesEjemplo}
                  />
                  <span className="mt-1 block text-xs font-normal text-slate-500">{ta.instruccionesAyuda}</span>
                </label>
              </>
            ) : (
              <label className="block cursor-pointer rounded-xl border-2 border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 hover:border-tinta-500 hover:bg-tinta-50">
                {archivos.length
                  ? formato(archivos.length > 1 ? tn.archivoN : tn.archivo1, { n: archivos.length, lista: archivos.map((f) => f.name).join(", ") })
                  : tn.elegirArchivos}
                <input
                  name="archivos"
                  type="file"
                  accept={ACEPTA_FOTOS_PDF}
                  multiple
                  className="sr-only"
                  onChange={(e) => setArchivos(Array.from(e.target.files ?? []))}
                />
              </label>
            )}
          </>
        )}

        {/* Tarea, Actividad y Ensayo: qué puede usar el alumno al entregar (al menos una opción). */}
        {esEntrega && (
          <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
            <p className="text-sm font-medium text-slate-700">{ta.entregaTitulo}</p>
            <div className="mt-2 flex flex-wrap gap-x-8 gap-y-3">
              <Interruptor
                etiqueta={`📎 ${ta.cargaArchivo}`}
                ayuda={ta.cargaArchivoAyuda}
                activo={permiteArchivo}
                onCambio={setPermiteArchivo}
                deshabilitado={permiteArchivo && !permiteFoto}
                textoSi={ta.encendido}
                textoNo={ta.apagado}
              />
              <Interruptor
                etiqueta={`📷 ${ta.tomarFoto}`}
                ayuda={ta.tomarFotoAyuda}
                activo={permiteFoto}
                onCambio={setPermiteFoto}
                deshabilitado={permiteFoto && !permiteArchivo}
                textoSi={ta.encendido}
                textoNo={ta.apagado}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">{ta.entregaAyuda}</p>
          </div>
        )}

        {/* f) En la misma línea: requiere solución, cómo se señalan los comentarios y la escala. */}
        <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
          <Basculante
            etiqueta={tn.requiereSolucion}
            valor={!sinSolucion}
            onCambio={(v) => {
              setSinSolucion(!v);
              // Sugerencia: sin solución (producciones escritas) se suele subrayar; se puede cambiar al lado.
              setEstilo(v ? "margen" : "subrayado");
            }}
            opciones={[
              { valor: true, texto: tn.si, ayuda: tm.incluirSolucionTexto },
              { valor: false, texto: tn.no, ayuda: tm.sinSolucionTexto },
            ]}
            className="max-w-[15rem]"
            ayuda={sinSolucion ? tm.sinSolucionTexto : tm.incluirSolucionTexto}
          />
          {(esContenido ? entregaContenido === "manuscrita" : !enPlataforma) && (
            <Basculante
              etiqueta={tn.comoComentarios}
              valor={estilo}
              onCambio={setEstilo}
              opciones={[
                { valor: "subrayado", texto: tn.subrayado, ayuda: tm.estiloSubrayadoTexto },
                { valor: "margen", texto: tn.numerado, ayuda: tm.estiloMargenTexto },
              ]}
              className="max-w-[17rem]"
              ayuda={estilo === "subrayado" ? tm.estiloSubrayadoTexto : tm.estiloMargenTexto}
            />
          )}
          <Basculante
            etiqueta={tn.escalaActividad}
            valor={escala}
            onCambio={setEscala}
            opciones={[
              { valor: "100", texto: "100" },
              { valor: "10", texto: "10" },
              { valor: "sin", texto: tn.sinPuntos },
            ]}
            className="max-w-[16rem]"
            ayuda={tn.escalaTexto}
          />
        </div>

        <PrecisionConfigurada modelos={modelos} plataforma={enPlataforma} />

        <FechasActividad />

        {estado === "enviando" && (
          <p className="rounded-lg bg-tinta-50 p-3 text-sm text-tinta-700" role="status">
            {esContenido ? tc.subiendo : modo === "ia" ? tn.disenando : tn.subiendo}
          </p>
        )}
        {estado === "error" && <p className="rounded-lg bg-error-suave p-3 text-sm text-error">{mensaje}</p>}
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-slate-500">{tn.sinCreditos}</p>
          <Boton type="submit" disabled={estado === "enviando" || (!esContenido && modo === "escaneada" && archivos.length === 0)}>
            {esContenido
              ? estado === "enviando"
                ? tc.creando
                : tc.crear
              : estado === "enviando"
                ? (modo === "ia" ? tn.generando : tn.subiendoCorto)
                : modo === "ia"
                  ? tn.generar
                  : tn.cargar}
          </Boton>
        </div>
      </div>
    </form>
  );
}

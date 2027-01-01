"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import type { EstiloCorreccion, Grupo, PrecisionIA, UsoModelo } from "@/lib/tipos";
import { MODELOS_PREDETERMINADOS } from "@/lib/configuracion";
import { PrecisionConfigurada } from "./precision-ia";
import { FechasActividad } from "./fechas-actividad";
import { MAX_VERSIONES, letraVersion } from "@/lib/versiones";
import { MAX_INTENTOS, MAX_MINUTOS, intentosPosibles } from "@/lib/intentos";
import type { TipoVersiones } from "@/lib/tipos";
import { Basculante } from "./basculante";
import { Boton, BotonLink, campo } from "./ui";
import { LARGO_ETIQUETA } from "@/lib/etiquetas";
import { formato, type Idioma } from "@/lib/i18n/idiomas";
import { useTextos } from "./proveedor-textos";
import { SelectorTemario, type AsignaturaParaAlta } from "./selector-temario";
import { AltaContenido, useErrorArchivos } from "./alta-contenido";
import { BarraTipos } from "./chips-tipo";
import { SelectorIdiomaActividad } from "./selector-idioma-actividad";
import { MAX_ANEXOS, ACEPTA_FOTOS_PDF, ACEPTA_ARCHIVOS } from "@/lib/contenido";
import { MAX_ARCHIVOS_IMPORTAR, MAX_AUDIOS_IMPORTAR } from "@/lib/importar-reactivos";
import { ENFOQUES, MAX_FASES, MINUTOS, MIN_FASES } from "@/lib/secuencia";
import type { EnfoqueSecuencia } from "@/lib/tipos";

/** Examen para "Cargar reactivos a plataforma": PDF, fotos o Word. */
const ACEPTA_EXAMEN = `${ACEPTA_FOTOS_PDF},.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document`;
/** Audios y videos del examen (los mismos que se aceptan como anexos). */
const ACEPTA_AUDIOS = ACEPTA_ARCHIVOS.split(",")
  .filter((x) => /^(audio|video)\//.test(x) || /^\.(mp3|m4a|wav|ogg|oga|aac|weba|mp4|m4v|webm|mov|ogv)$/.test(x))
  .join(",");
import { esEtiquetaContenido, esEtiquetaProyecto, esEtiquetaSecuencia } from "@/lib/iconos-tipo";
import { esEtiquetaEntrega, esEtiquetaQuiz, type TipoQuiz } from "@/lib/alta-reactivos";
import { CampoInstruccionesActividad, OpcionModalidad, OpcionesEntrega, SubmenuTiposQuiz } from "./opciones-alta";

type Modo = "ia" | "escaneada" | "importar" | "manual" | "secuencia";
type Formato = "manuscrita" | "plataforma";

/** Paso 1: crear la actividad con IA, cargarla escaneada, cargar los reactivos de un examen a plataforma o armarla a mano. */
export function NuevaActividad({
  grupos,
  hoy,
  grupoInicial,
  modelos = MODELOS_PREDETERMINADOS,
  adaptativo = true,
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
  /** Selección adaptativa del modelo de evaluación encendida en Configuración. */
  adaptativo?: boolean;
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
  // En plataforma la actividad la arma la IA: con un prompt o transcribiendo un examen ya hecho.
  const enPlataforma = formatoAct === "plataforma";
  // "Secuencia didáctica" es un tipo de actividad: al elegirlo, el alta es la de la secuencia.
  const esSecuencia = esEtiquetaSecuencia(etiqueta);
  const modo: Modo = esSecuencia ? "secuencia" : enPlataforma && modoElegido === "escaneada" ? "ia" : modoElegido;
  const [archivos, setArchivos] = useState<File[]>([]);
  // "Cargar reactivos a plataforma": el examen (PDF, fotos o Word) y sus audios o videos.
  const [examen, setExamen] = useState<File[]>([]);
  const [audios, setAudios] = useState<File[]>([]);
  const [sinSolucion, setSinSolucion] = useState(false);
  const [estilo, setEstilo] = useState<EstiloCorreccion>("margen");
  const [escala, setEscala] = useState<"100" | "10" | "sin">("100");
  const [versiones, setVersiones] = useState(1);
  // Versiones B, C…: con otros valores numéricos o con ejercicios nuevos del mismo tema.
  const [tipoVersiones, setTipoVersiones] = useState<TipoVersiones>("valores");
  // En plataforma: minutos del timer (0 = sin límite) e intentos del alumno.
  const [tiempo, setTiempo] = useState(0);
  const [intentos, setIntentos] = useState(1);
  const [estado, setEstado] = useState<"listo" | "enviando" | "error">("listo");
  const [mensaje, setMensaje] = useState("");
  // Actividad de contenido (tipo "Contenido"): material anexo, texto opcional y preguntas de comprensión.
  const tc = t.contenido;
  const esContenidoEtiqueta = esEtiquetaContenido(etiqueta) || etiqueta.trim().toLowerCase() === tc.chip.toLowerCase();
  // "Creación manual" también existe para Contenido: entonces se arma como cualquier otra actividad.
  const esContenido = esContenidoEtiqueta && modoElegido !== "manual";
  // Versiones que se van a pedir (solo con la IA y si la actividad lleva solución).
  const conVersiones = !esContenido && modo === "ia" && !sinSolucion;
  const versionesPedidas = conVersiones ? versiones : 1;
  // Cada intento es una versión distinta: con IA, no más intentos que versiones. En manuscrita
  // solo hay intentos con 2 o más versiones (cada intento es otra hoja).
  const maxIntentos = modo === "ia" ? intentosPosibles(versionesPedidas) : MAX_INTENTOS;
  const intentosElegidos = Math.min(intentos, maxIntentos);
  const intentosManuscrita = !enPlataforma && conVersiones && versiones > 1;
  const tma = t.manual;
  const tsq = t.secuencia;
  // "Secuencia didáctica": enfoque, número de fases y duración de la clase.
  const [enfoque, setEnfoque] = useState<EnfoqueSecuencia>("simulador");
  const [fases, setFases] = useState(4);
  const [minutos, setMinutos] = useState<number>(90);
  const [anexos, setAnexos] = useState<File[]>([]);
  const [instruccionesAlumno, setInstruccionesAlumno] = useState("");
  const [comprension, setComprension] = useState(0);
  const errorArchivos = useErrorArchivos();
  // Quiz y Examen: tipos de reactivo (vacío = mézclalos) y quién califica los de carga de archivo.
  const [tiposQuiz, setTiposQuiz] = useState<TipoQuiz[]>([]);
  const [archivosCalifica, setArchivosCalifica] = useState<"ia" | "profesor">("ia");
  // Tarea, Actividad y Ensayo: lo que permite la entrega del alumno (ambos encendidos por omisión).
  const [permiteArchivo, setPermiteArchivo] = useState(true);
  const [permiteFoto, setPermiteFoto] = useState(true);
  // Modalidad: individual o en equipo (un integrante entrega por todos).
  const [modalidad, setModalidad] = useState<"individual" | "equipo">("individual");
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
  const tiposSugeridos = [...(etiquetasCurso[grupoSel] ?? []), ...t.profesor.etiquetas.sugeridas, t.secuencia.tarjeta].filter(
    (e, i, xs) => !esEtiquetaProyecto(e) && xs.findIndex((x) => x.toLowerCase() === e.toLowerCase()) === i,
  );

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    if (esContenido) {
      // Basta el material o el texto para el alumno (las instrucciones son opcionales).
      const problema = errorArchivos(anexos, MAX_ANEXOS) || (instruccionesAlumno.trim() || anexos.length ? "" : tc.errorVacio);
      if (problema) {
        setEstado("error");
        setMensaje(problema);
        return;
      }
      datos.set("modo", "contenido");
      datos.set("formato", comprension > 0 ? "plataforma" : "manuscrita");
      datos.set("instruccionesAlumno", instruccionesAlumno);
      datos.set("comprension", comprension > 0 ? "1" : "");
      datos.set("preguntasComprension", String(comprension));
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
    datos.set("formato", modo === "importar" ? "plataforma" : formatoAct);
    if (modo === "manual") {
      if (!String(datos.get("estructura") ?? "").trim()) {
        setEstado("error");
        setMensaje(tma.sinEstructura);
        return;
      }
      datos.delete("prompt");
    }
    if (modo === "secuencia") {
      if (String(datos.get("peticion") ?? "").trim().length < 10) {
        setEstado("error");
        setMensaje(tsq.sinPeticion);
        return;
      }
      datos.delete("prompt");
    }
    if (modo === "importar") {
      if (!examen.length) {
        setEstado("error");
        setMensaje(t.importar.sinExamen);
        return;
      }
      const problema = errorArchivos(audios, MAX_AUDIOS_IMPORTAR);
      if (problema) {
        setEstado("error");
        setMensaje(problema);
        return;
      }
      datos.delete("prompt");
      datos.delete("examen");
      datos.delete("audios");
      examen.slice(0, MAX_ARCHIVOS_IMPORTAR).forEach((f) => datos.append("examen", f));
      audios.forEach((f) => datos.append("audios", f));
    }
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
  const grupoActual = grupos.find((g) => g.id === grupoSel);
  // Tarjetas compactas para elegir cómo se arma la hoja manuscrita: con IA o escaneada.
  const opcion = (valor: Modo, titulo: string, texto: string, icono: string) => (
    <button
      type="button"
      onClick={() => {
        setModo(valor);
        // Los reactivos cargados de un examen se contestan en la app.
        if (valor === "importar") setFormatoAct("plataforma");
      }}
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
  // Contenido: tarjeta del material de siempre (al lado de "Creación manual").
  const opcionContenido = (
    <button
      type="button"
      onClick={() => setModo("ia")}
      aria-pressed={modoElegido !== "manual"}
      className={`flex items-start gap-3 rounded-xl px-4 py-3 text-left ring-2 transition ${
        modoElegido !== "manual" ? "bg-tinta-50 ring-tinta-500" : "bg-white ring-slate-200 hover:ring-slate-300"
      }`}
    >
      <span className="text-2xl" aria-hidden>
        📎
      </span>
      <span>
        <span className="block text-sm font-semibold text-slate-900">{tc.modoTitulo}</span>
        <span className="mt-0.5 block text-xs text-slate-600">{tc.modoTexto}</span>
      </span>
    </button>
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
              onCambio={(f) => {
                setFormatoAct(f);
                // Volver a la hoja impresa deja la carga de reactivos (solo existe en plataforma).
                if (f === "manuscrita" && modoElegido === "importar") setModo("ia");
              }}
              opciones={[
                { valor: "manuscrita", texto: tn.manuscrita, icono: "✍️", ayuda: tn.manuscritaTexto },
                { valor: "plataforma", texto: tn.plataformaCorto, icono: "📱", ayuda: tn.enPlataformaTexto },
              ]}
              ayuda={enPlataforma ? tn.enPlataformaTexto : tn.manuscritaTexto}
              className="w-fit max-w-[17rem]"
            />
          )}
          {/* Número de versiones (A, B, C…), entre el formato y el idioma; "Otro" para más de 4. */}
          {conVersiones && (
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
                ayuda={versiones > 1 ? formato(tipoVersiones === "nuevos" ? tn.versionesLetrasNuevos : tn.versionesLetras, { l: Array.from({ length: versiones }, (_, k) => letraVersion(k)).join(", ") }) : tn.versionesAyuda}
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
          {/* Con 2 o más versiones, el profesor decide cómo cambian: otros valores o ejercicios nuevos. */}
          {conVersiones && versiones > 1 && (
            <div className="w-fit max-w-[28rem] min-w-0">
              <input type="hidden" name="tipoVersiones" value={tipoVersiones} />
              <Basculante
                etiqueta={tn.tipoVersiones}
                valor={tipoVersiones}
                onCambio={(v) => setTipoVersiones(v)}
                opciones={[
                  { valor: "valores", texto: tn.tipoVersionesValores, icono: "🔢", ayuda: tn.tipoVersionesValoresAyuda },
                  { valor: "nuevos", texto: tn.tipoVersionesNuevos, icono: "✨", ayuda: tn.tipoVersionesNuevosAyuda },
                ]}
                ayuda={tipoVersiones === "nuevos" ? tn.tipoVersionesNuevosAyuda : tn.tipoVersionesValoresAyuda}
              />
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

        {/* Modalidad de la actividad: individual o en equipo. */}
        <OpcionModalidad valor={modalidad} onCambio={setModalidad} />

        {/* En plataforma: timer de actividad y número de intentos. En manuscrita con versiones,
            solo los intentos (cada intento es otra hoja, de otra versión). */}
        {((enPlataforma && !esContenido) || intentosManuscrita) && (
          <div className="flex flex-wrap items-start gap-x-6 gap-y-4 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
            {enPlataforma && (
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
            )}
            <div className="w-fit max-w-full min-w-0">
              <input type="hidden" name="intentos" value={intentosElegidos} />
              <Basculante
                etiqueta={`🔁 ${tn.intentos}`}
                valor={String(intentosElegidos)}
                onCambio={(v) => setIntentos(Number(v))}
                opciones={Array.from({ length: maxIntentos }, (_, k) => ({ valor: String(k + 1), texto: String(k + 1) }))}
                ayuda={
                  modo === "ia"
                    ? versionesPedidas > 1
                      ? formato(enPlataforma ? tn.intentosVersiones : tn.intentosManuscrita, { n: maxIntentos })
                      : tn.intentosSinVersiones
                    : intentosElegidos === 1
                      ? tn.intentosUno
                      : tn.intentosRepite
                }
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
          <SubmenuTiposQuiz etiqueta={etiqueta} tipos={tiposQuiz} onTipos={setTiposQuiz} califica={archivosCalifica} onCalifica={setArchivosCalifica} />
        )}

        {esContenido ? (
          <>
            {/* Marca para la ruta del alta (globals.css): solo material = solo Alta; con preguntas = Alta, Solución y Evaluación. */}
            <span hidden data-ruta-contenido={comprension > 0 ? "cuestionario" : "material"} />
            {/* Contenido: el material de siempre o "Creación manual". */}
            <div className="grid gap-3 sm:grid-cols-2">
              {opcionContenido}
              {opcion("manual", tma.tarjeta, tma.tarjetaTexto, "🛠️")}
            </div>
            <AltaContenido
              anexos={anexos}
              onAnexos={setAnexos}
              instrucciones={instruccionesAlumno}
              onInstrucciones={setInstruccionesAlumno}
              comprension={comprension}
              onComprension={setComprension}
              puntosTarea={escala === "10" ? 10 : 100}
              datosIA={() => {
                const d = formRef.current ? new FormData(formRef.current) : new FormData();
                return { titulo: String(d.get("titulo") ?? ""), grupo: grupoSel, idioma: String(d.get("idioma") ?? "") };
              }}
            />
          </>
        ) : (
          <>
            {esContenidoEtiqueta ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {opcionContenido}
                {opcion("manual", tma.tarjeta, tma.tarjetaTexto, "🛠️")}
              </div>
            ) : esSecuencia ? (
              <p className="rounded-xl bg-tinta-50 px-4 py-3 text-sm text-tinta-800 ring-1 ring-tinta-200">
                <span aria-hidden>🧭 </span>
                {tsq.tarjetaTexto}
              </p>
            ) : (
              <div className={`grid gap-3 ${enPlataforma ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4"}`}>
                {opcion("ia", tn.conIA, tn.conIATexto, "✨")}
                {!enPlataforma && opcion("escaneada", tn.escaneada, tn.escaneadaTexto, "📄")}
                {opcion("importar", t.importar.tarjeta, t.importar.tarjetaTexto, "📥")}
                {opcion("manual", tma.tarjeta, tma.tarjetaTexto, "🛠️")}
              </div>
            )}
            {modo === "manual" ? (
              <>
                {/* Creación manual: solo la estructura (secciones); el contenido y los reactivos se arman en el editor. */}
                <label className="block text-sm font-bold text-slate-900">
                  {tma.estructura}
                  <textarea name="estructura" rows={6} maxLength={4000} className={`${campo} font-normal`} placeholder={tma.estructuraEjemplo} />
                  <span className="mt-1 block text-xs font-normal text-slate-500">{tma.estructuraAyuda}</span>
                </label>
                <CampoInstruccionesActividad />
              </>
            ) : modo === "secuencia" ? (
              <div className="space-y-4">
                {/* Secuencia didáctica: lo que quiere lograr, recursos, enfoque, fases y duración. */}
                <label className="block text-sm font-bold text-slate-900">
                  {tsq.peticion}
                  <textarea name="peticion" rows={6} required minLength={10} maxLength={4000} className={`${campo} font-normal`} placeholder={tsq.peticionEjemplo} />
                  <span className="mt-1 block text-xs font-normal text-slate-500">{tsq.peticionAyuda}</span>
                </label>
                <label className="block text-sm font-bold text-slate-900">
                  {tsq.recursos}
                  <textarea name="recursos" rows={3} maxLength={2000} className={`${campo} font-normal`} placeholder={tsq.recursosEjemplo} />
                  <span className="mt-1 block text-xs font-normal text-slate-500">{tsq.recursosAyuda}</span>
                </label>
                <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
                  <div className="w-fit max-w-full min-w-0">
                    <input type="hidden" name="enfoque" value={enfoque} />
                    <Basculante
                      etiqueta={tsq.enfoque}
                      valor={enfoque}
                      onCambio={setEnfoque}
                      opciones={ENFOQUES.map((e) => ({ valor: e, texto: tsq.enfoques[e].texto, ayuda: tsq.enfoques[e].ayuda }))}
                      ayuda={tsq.enfoques[enfoque].ayuda}
                    />
                  </div>
                  <div className="w-fit max-w-full min-w-0">
                    <input type="hidden" name="fases" value={fases} />
                    <Basculante
                      etiqueta={tsq.fases}
                      valor={String(fases)}
                      onCambio={(v) => setFases(Number(v))}
                      opciones={Array.from({ length: MAX_FASES - MIN_FASES + 1 }, (_, k) => ({ valor: String(k + MIN_FASES), texto: String(k + MIN_FASES) }))}
                      ayuda={tsq.fasesAyuda}
                    />
                  </div>
                  <div className="w-fit max-w-full min-w-0">
                    <input type="hidden" name="minutos" value={minutos} />
                    <Basculante
                      etiqueta={`⏱️ ${tsq.minutos}`}
                      valor={String(minutos)}
                      onCambio={(v) => setMinutos(Number(v))}
                      opciones={MINUTOS.map((m) => ({ valor: String(m), texto: `${m}′` }))}
                      ayuda={tsq.minutosAyuda}
                    />
                  </div>
                </div>
                <CampoInstruccionesActividad />
              </div>
            ) : modo === "importar" ? (
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-bold text-slate-900">{t.importar.examen}</p>
                  <label className="mt-1 block cursor-pointer rounded-xl border-2 border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 hover:border-tinta-500 hover:bg-tinta-50">
                    {examen.length
                      ? formato(examen.length > 1 ? t.importar.archivoN : t.importar.archivo1, { n: examen.length, lista: examen.map((f) => f.name).join(", ") })
                      : t.importar.elegirExamen}
                    <input type="file" accept={ACEPTA_EXAMEN} multiple className="sr-only" onChange={(e) => setExamen(Array.from(e.target.files ?? []).slice(0, MAX_ARCHIVOS_IMPORTAR))} />
                  </label>
                  <p className="mt-1 text-xs text-slate-500">{t.importar.tipos}</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">🎧 {t.importar.audios}</p>
                  <label className="mt-1 block cursor-pointer rounded-xl border-2 border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 hover:border-tinta-500 hover:bg-tinta-50">
                    {audios.length
                      ? audios.map((f, i) => `${i + 1}) ${f.name}`).join("  ·  ")
                      : t.importar.elegirAudios}
                    <input type="file" accept={ACEPTA_AUDIOS} multiple className="sr-only" onChange={(e) => setAudios(Array.from(e.target.files ?? []).slice(0, MAX_AUDIOS_IMPORTAR))} />
                  </label>
                  <p className="mt-1 text-xs text-slate-500">{t.importar.audiosAyuda}</p>
                </div>
                <label className="block text-sm font-bold text-slate-900">
                  {t.importar.indicaciones}
                  <textarea name="indicaciones" rows={3} maxLength={2000} className={`${campo} font-normal`} placeholder={t.importar.indicacionesEjemplo} />
                </label>
              </div>
            ) : modo === "ia" ? (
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
                <CampoInstruccionesActividad />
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
        {esEntrega && <OpcionesEntrega archivo={permiteArchivo} foto={permiteFoto} onArchivo={setPermiteArchivo} onFoto={setPermiteFoto} />}

        {/* f) En la misma línea: requiere solución, cómo se señalan los comentarios y la escala. */}
        <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
          {/* Contenido: la solución es la clave de las preguntas y no hay comentarios que señalar. */}
          {!esContenido && (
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
          )}
          {!esContenido && !enPlataforma && (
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
          {/* Contenido sin preguntas no se califica; con preguntas, sobre 100 o sobre 10. */}
          {(!esContenido || comprension > 0) && (
            <Basculante
              etiqueta={tn.escalaActividad}
              valor={esContenido && escala === "sin" ? "100" : escala}
              onCambio={setEscala}
              opciones={[
                { valor: "100" as const, texto: "100" },
                { valor: "10" as const, texto: "10" },
                ...(esContenido ? [] : [{ valor: "sin" as const, texto: tn.sinPuntos }]),
              ]}
              className="max-w-[16rem]"
              ayuda={tn.escalaTexto}
            />
          )}
        </div>

        <PrecisionConfigurada modelos={modelos} plataforma={enPlataforma} adaptativo={adaptativo} />

        <FechasActividad />

        {estado === "enviando" && (
          <p className="rounded-lg bg-tinta-50 p-3 text-sm text-tinta-700" role="status">
            {esContenido ? tc.subiendo : modo === "manual" ? tma.creando : modo === "secuencia" ? tsq.creando : modo === "importar" ? t.importar.cargando : modo === "ia" ? tn.disenando : tn.subiendo}
          </p>
        )}
        {estado === "error" && <p className="rounded-lg bg-error-suave p-3 text-sm text-error">{mensaje}</p>}
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-slate-500">{tn.sinCreditos}</p>
          <Boton type="submit" disabled={estado === "enviando" || (!esContenido && modo === "escaneada" && archivos.length === 0) || (!esContenido && modo === "importar" && examen.length === 0)}>
            {esContenido
              ? estado === "enviando"
                ? tc.creando
                : tc.crear
              : estado === "enviando"
                ? (modo === "manual" ? tma.botonCargando : modo === "secuencia" ? tsq.botonCargando : modo === "importar" ? t.importar.botonCargando : modo === "ia" ? tn.generando : tn.subiendoCorto)
                : modo === "manual"
                  ? tma.boton
                  : modo === "secuencia"
                  ? tsq.boton
                  : modo === "importar"
                  ? t.importar.boton
                  : modo === "ia"
                    ? tn.generar
                    : tn.cargar}
          </Boton>
        </div>
      </div>
    </form>
  );
}

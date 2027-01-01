import { precisionDisenoPropia } from "@/lib/configuracion";
import { after } from "next/server";
import { enviarDetonadores } from "@/lib/detonadores-avisos";
import { paginasEstimadas } from "@/lib/cuadros-hoja";
import { PDFDocument } from "pdf-lib";
import { borrarCarpeta, guardarArchivo, leer, leerArchivo, modificar, slug } from "@/lib/almacen";
import { ErrorIA, generarActividad, generarVersiones, preguntasComprension, proponerRubrica } from "@/lib/ia";
import { cantidadVersiones } from "@/lib/versiones";
import { intentosConVersiones, leerIntentos, leerMinutos } from "@/lib/intentos";
import { guardarSubidos } from "@/lib/imagenes";
import { profesorActual } from "@/lib/sesion";
import type { Actividad } from "@/lib/tipos";
import { leerFechas, type FechasActividad } from "@/lib/periodo";
import { detectarIdioma } from "@/lib/i18n/detectar";
import { esIdioma } from "@/lib/i18n/idiomas";
import { leerVariante } from "@/lib/i18n/variantes";
import { limpiarEtiqueta } from "@/lib/etiquetas";
import { leerFormato } from "@/lib/plataforma";
import { leerTemarioActividad, temarioComoTexto } from "@/lib/asignaturas";
import { MAX_ANEXOS, camposContenidoSimple, cuestionarioContenido, leerPreguntasComprension, renglonesInstrucciones } from "@/lib/contenido";
import { hayQueLeer, materialParaIA } from "@/lib/material-ia";
import { ErrorArchivos, guardarArchivosContenido } from "@/lib/subir-contenido";
import { diccionarioDe } from "@/lib/i18n/diccionario";
import { ErrorImportar, guardarRecorte, paginasDelExamen } from "@/lib/importar-servidor";
import { importarReactivos } from "@/lib/ia-importar";
import { MAX_ARCHIVOS_IMPORTAR, MAX_AUDIOS_IMPORTAR, normalizarImportada } from "@/lib/importar-reactivos";
import { claseDeArchivo } from "@/lib/contenido";
import { compilarManual, seccionesDeEstructura } from "@/lib/manual";
import { generarSecuencia } from "@/lib/ia-secuencia";
import { estructuraDeSecciones, leerEnfoque, leerFases, leerMinutos as leerMinutosClase, secuenciaASecciones } from "@/lib/secuencia";
import type { FiguraReactivo, RecursoActividad } from "@/lib/tipos";
import { esEtiquetaQuiz, leerArchivosCalifica, leerEntregaPermite, leerInstruccionesActividad, leerTiposQuiz, pistaTiposQuiz } from "@/lib/alta-reactivos";

export const maxDuration = 300;

// Paso 1: crear la actividad. Dos opciones:
// - "ia": Claude genera la actividad (reactivos, puntos, instrucciones) a partir del prompt del profesor.
// - "escaneada": el profesor sube su actividad en blanco (fotos o PDF).
// - "importar": "Cargar reactivos a plataforma": el profesor sube un examen ya hecho (PDF, fotos o
//   Word) y sus audios; la IA transcribe los reactivos con su tipo y se conservan los recursos.
// - "manual": "Creación manual": el profesor escribe la estructura y arma el contenido y los
//   reactivos a mano en el editor.
// - "secuencia": "Secuencia didáctica": la IA redacta la secuencia de aprendizaje activo (para
//   empezar a pensar, objetivo, caja de herramientas, fases con predicción, pasos y preguntas, y
//   cierre) y queda como una actividad de "Creación manual" que el profesor ajusta en el editor.
// - "contenido": el profesor anexa material (PDF, Word, Excel, PowerPoint, audio o video) con
//   instrucciones; el alumno entrega a mano (fotos) o con evidencia digital.
// Generar o cargar la actividad no consume créditos.
export async function POST(req: Request) {
  const profesor = await profesorActual();
  if (!profesor) return Response.json({ error: "Inicia sesión" }, { status: 401 });
  const form = await req.formData();
  const modo = String(form.get("modo") ?? "");
  const titulo = String(form.get("titulo") ?? "").trim().slice(0, 120);
  const grupoId = String(form.get("grupo") ?? "");
  const fecha = String(form.get("fecha") || new Date().toISOString().slice(0, 10));
  const instrucciones = String(form.get("instrucciones") ?? "").trim();
  const db = await leer();
  const grupo = db.grupos.find((g) => g.id === grupoId && g.profesorId === profesor.id);
  // Unidad y temas del syllabus elegidos (solo de las asignaturas del profesor).
  const temario = leerTemarioActividad(form.get("temario"), (db.asignaturas ?? []).filter((a) => a.profesorId === profesor.id));
  let fechas: FechasActividad;
  try {
    fechas = leerFechas({
      visibleDesde: String(form.get("visibleDesde") ?? ""),
      envioDesde: String(form.get("envioDesde") ?? ""),
      envioHasta: String(form.get("envioHasta") ?? ""),
      resultadosDesde: String(form.get("resultadosDesde") ?? ""),
    });
  } catch (e) {
    const motivo = e instanceof Error && e.message !== "Fecha y hora no válidas" ? e.message : "Una de las fechas y horas no es válida";
    return Response.json({ error: motivo }, { status: 400 });
  }
  if (!titulo || !grupo) return Response.json({ error: "Escribe el título y elige el grupo" }, { status: 400 });

  const idiomaElegido = form.get("idioma");
  // Variante regional del idioma (español de Argentina, de España…), con el país de 2 letras.
  const variante = leerVariante(form.get("variante"), esIdioma(idiomaElegido) ? idiomaElegido : undefined);
  // Manuscrita (hoja impresa con QR) o en plataforma (el alumno contesta en la app).
  // Los reactivos cargados de un examen siempre se responden en la plataforma.
  const formato = modo === "importar" ? "plataforma" : leerFormato(form.get("formato"));
  if (formato === "plataforma" && modo !== "ia" && modo !== "contenido" && modo !== "importar" && modo !== "manual" && modo !== "secuencia") return Response.json({ error: "Las actividades en plataforma se generan con IA" }, { status: 400 });
  const id = slug(titulo);
  const base: Actividad = {
    id,
    grupoId,
    titulo,
    descripcion: "",
    fechaAplicacion: fecha,
    // Fecha y hora del alta: se imprime en el encabezado junto al cierre de la entrega.
    creadaEn: new Date().toISOString(),
    // Se recalcula por código con los reactivos generados (paginación automática).
    paginas: 1,
    estado: "esperando_entregas",
    instrucciones,
    reactivos: [],
    rubricaConfirmada: false,
    escala: form.get("escala") === "10" ? 10 : 100,
    // "Sin puntos": rúbrica sin puntaje (solo aciertos y elementos a corregir).
    sinPuntaje: form.get("escala") === "sin" || undefined,
    ...fechas,
    // Sin precisión propia: se evalúa con la de Configuración para su formato (manuscrita o plataforma).
    // Modelo de diseño propio (panel plegable del alta): solo para diseñar esta actividad.
    precisionDiseno: precisionDisenoPropia(form.get("diseno_punto"), profesor.config),
    // Ensayos, producciones escritas o análisis: no requieren solución.
    sinSolucion: form.get("sinSolucion") === "1" || undefined,
    estiloCorreccion: form.get("estiloCorreccion") === "subrayado" ? "subrayado" : "margen",
    idioma: esIdioma(idiomaElegido) ? idiomaElegido : undefined,
    variante,
    // Tipo de actividad: agrupa la actividad en el cuaderno y en el plan de evaluación.
    etiqueta: limpiarEtiqueta(form.get("etiqueta")),
    formato: formato === "plataforma" ? "plataforma" : undefined,
    temario,
    // Modalidad: individual (sin valor) o en equipo.
    enEquipo: form.get("modalidad") === "equipo" || undefined,
    // Tarea, Actividad y Ensayo: lo que permite la entrega (cargar PDF, tomar foto).
    entregaPermite: modo === "contenido" ? undefined : leerEntregaPermite(limpiarEtiqueta(form.get("etiqueta")), form.get("permiteArchivo"), form.get("permiteFoto")),
    // En plataforma: timer de actividad (minutos) y número de intentos.
    ...(formato === "plataforma" && (modo === "ia" || modo === "importar" || modo === "manual" || modo === "secuencia") ? { tiempoMinutos: leerMinutos(form.get("tiempo")), intentos: leerIntentos(form.get("intentos")) } : {}),
  };

  if (modo === "ia") {
    const prompt = String(form.get("prompt") ?? "").trim().slice(0, 4000);
    if (prompt.length < 10) return Response.json({ error: "Describe la actividad: tipo de reactivos, ponderaciones y temas" }, { status: 400 });
    // Quiz y Examen: tipos de reactivo elegidos en el submenú (vacío = la IA los combina).
    const tiposQuiz = esEtiquetaQuiz(base.etiqueta) ? leerTiposQuiz(form.get("tiposReactivo")) : [];
    // Instrucciones para la actividad: se imprimen tal cual; la IA las conoce para no repetirlas.
    const instruccionesActividad = leerInstruccionesActividad(form.get("instruccionesActividad"));
    const contexto = [
      prompt,
      pistaTiposQuiz(tiposQuiz, base.formato ?? "manuscrita"),
      instruccionesActividad ? `Instrucciones para la actividad que escribió el profesor (ya van impresas en la hoja después del nombre del alumno; no las repitas en tus instrucciones):\n${instruccionesActividad}` : "",
      temarioComoTexto(temario),
    ];
    try {
      const generada = await generarActividad(
        { titulo, materia: grupo.materia, grupo: grupo.nombre, prompt: contexto.filter(Boolean).join("\n\n"), paginas: base.paginas, escala: base.escala, sinSolucion: base.sinSolucion, formato: base.formato },
        { profesorId: profesor.id, actividadId: id, precision: base.precisionDiseno, idioma: esIdioma(idiomaElegido) ? idiomaElegido : detectarIdioma(`${titulo}\n${prompt}`), variante },
      );
      Object.assign(base, {
        origen: "ia",
        prompt,
        instruccionesActividad,
        // Se guardan para volver a mostrarlos (y regenerar) en "Editar actividad".
        tiposReactivo: tiposQuiz.length ? tiposQuiz : undefined,
        // Quién califica los reactivos de carga de archivo (sin valor, la IA).
        archivosCalifica: generada.reactivos.some((r) => r.tipo === "carga_archivo") ? leerArchivosCalifica(form.get("archivosCalifica")) : undefined,
        instruccionesAlumno: generada.instrucciones,
        criterios: generada.criterios,
        reactivos: generada.reactivos,
        paginas: paginasEstimadas(generada.reactivos, [...generada.instrucciones, ...(instruccionesActividad ? [instruccionesActividad] : [])]),
      });
      // Versiones B, C…: los mismos reactivos con otros valores numéricos o ejercicios nuevos del
      // mismo tema, como elija el profesor (no aplica a producciones escritas).
      const versiones = base.sinSolucion ? 1 : cantidadVersiones(form.get("versiones"));
      // Cada intento es una versión distinta: no más intentos que versiones. En manuscrita solo
      // hay intentos con versiones (cada intento es otra hoja).
      const intentosPedidos = intentosConVersiones(leerIntentos(form.get("intentos")), versiones);
      base.intentos = intentosPedidos > 1 ? intentosPedidos : base.formato === "plataforma" ? 1 : undefined;
      if (versiones > 1) {
        base.tipoVersiones = form.get("tipoVersiones") === "nuevos" ? "nuevos" : undefined;
        base.versiones = await generarVersiones(base, versiones, {
          profesorId: profesor.id,
          actividadId: id,
          precision: base.precisionDiseno,
          idioma: esIdioma(idiomaElegido) ? idiomaElegido : detectarIdioma(`${titulo}\n${prompt}`),
          variante,
        });
      }
    } catch (e) {
      console.error(e);
      return Response.json({ error: e instanceof ErrorIA ? e.message : "No se pudo generar la actividad." }, { status: 502 });
    }
  } else if (modo === "escaneada") {
    const archivos = form.getAll("archivos").filter((f): f is File => f instanceof File && f.size > 0);
    if (archivos.length === 0) return Response.json({ error: "Sube las fotos o el PDF de tu actividad" }, { status: 400 });
    if (archivos.length > 10) return Response.json({ error: "Máximo 10 archivos" }, { status: 400 });
    try {
      const { rutas, paraIA } = await guardarSubidos(archivos, `actividades/${id}/hoja`, guardarArchivo);
      let paginas = 0;
      for (const r of rutas) paginas += r.endsWith(".pdf") ? (await PDFDocument.load(leerArchivo(r), { ignoreEncryption: true })).getPageCount() : 1;
      Object.assign(base, { origen: "escaneada", archivos: rutas, paginas: Math.max(1, Math.min(20, paginas)) });
      if (base.sinSolucion) {
        // Sin solución: la rúbrica (reactivos y criterios de composición escrita) sale de la hoja en blanco.
        try {
          const { reactivos, criterios, recomendaciones } = await proponerRubrica(
            paraIA,
            { titulo, instrucciones, sinSolucion: true },
            { profesorId: profesor.id, actividadId: id, precision: base.precisionDiseno, idioma: esIdioma(idiomaElegido) ? idiomaElegido : undefined, variante },
          );
          Object.assign(base, { reactivos, criterios, recomendaciones });
        } catch (e) {
          console.error(e);
          borrarCarpeta(`actividades/${id}`);
          return Response.json({ error: e instanceof ErrorIA ? e.message : "No se pudo leer la actividad." }, { status: 502 });
        }
      }
    } catch {
      borrarCarpeta(`actividades/${id}`);
      return Response.json({ error: "Algún archivo no es una imagen o PDF válido" }, { status: 400 });
    }
  } else if (modo === "importar") {
    const examen = form.getAll("examen").filter((f): f is File => f instanceof File && f.size > 0);
    const audios = form.getAll("audios").filter((f): f is File => f instanceof File && f.size > 0);
    if (!examen.length) return Response.json({ error: "Sube el examen: PDF, fotos o Word" }, { status: 400 });
    if (examen.length > MAX_ARCHIVOS_IMPORTAR) return Response.json({ error: `Máximo ${MAX_ARCHIVOS_IMPORTAR} archivos del examen` }, { status: 400 });
    if (audios.length > MAX_AUDIOS_IMPORTAR) return Response.json({ error: `Máximo ${MAX_AUDIOS_IMPORTAR} audios` }, { status: 400 });
    const noAudio = audios.find((f) => {
      const c = claseDeArchivo(f.name, f.type);
      return c !== "audio" && c !== "video";
    });
    if (noAudio) return Response.json({ error: `${noAudio.name} no es un audio ni un video` }, { status: 400 });
    const indicaciones = String(form.get("indicaciones") ?? "").trim().slice(0, 2000);
    const idioma = esIdioma(idiomaElegido) ? idiomaElegido : undefined;
    try {
      const { originales, paginas, jpgs } = await paginasDelExamen(examen, `actividades/${id}/examen`);
      // Audios y videos del profesor: se guardan como los anexos (revisados por su contenido).
      const guardados = audios.length ? (await guardarArchivosContenido(audios, `actividades/${id}/recursos`, MAX_AUDIOS_IMPORTAR, "audio-")).anexos : [];
      const salida = await importarReactivos(
        { titulo, materia: grupo.materia, paginas, audios: audios.map((f) => f.name), indicaciones, escala: base.escala ?? 100 },
        { profesorId: profesor.id, actividadId: id, precision: base.precisionDiseno, idioma, variante },
      );
      const limpia = normalizarImportada(salida, { paginas: jpgs.length, audios: guardados.length, escala: base.escala ?? 100 });
      // Recursos: el audio que le toca y los recortes de las lecturas e imágenes del original.
      const recursos: RecursoActividad[] = [];
      for (const r of limpia.recursos) {
        const { audio, recorte, recortesExtra, ...resto } = r;
        const anexo = audio ? guardados[audio - 1] : undefined;
        const imagen = recorte ? await guardarRecorte(jpgs, recorte, `actividades/${id}/recursos/${r.id}.jpg`) : undefined;
        const imagenesExtra: string[] = [];
        for (const [k, c] of (recortesExtra ?? []).entries()) {
          const extra = await guardarRecorte(jpgs, c, `actividades/${id}/recursos/${r.id}-${k + 2}.jpg`);
          if (extra) imagenesExtra.push(extra);
        }
        recursos.push({
          ...resto,
          ...(anexo ? { archivo: anexo.ruta, nombre: anexo.nombre, clase: anexo.clase } : {}),
          ...(imagen ? { imagen } : {}),
          ...(imagenesExtra.length ? { imagenesExtra } : {}),
        });
      }
      // Audios que la IA no asignó: se agregan como recursos sueltos para que el profesor los acomode.
      for (const a of guardados) {
        if (recursos.some((r) => r.archivo === a.ruta)) continue;
        recursos.push({ id: `r${recursos.length + 1}`, tipo: "audio", titulo: a.nombre, archivo: a.ruta, nombre: a.nombre, clase: a.clase });
      }
      const reactivos = [];
      for (const [i, r] of limpia.reactivos.entries()) {
        const figuras: FiguraReactivo[] = [];
        for (const [k, f] of limpia.figuras[i].entries()) {
          const archivo = await guardarRecorte(jpgs, f.recorte, `actividades/${id}/recursos/reactivo-${r.numero}-${k + 1}.jpg`);
          if (archivo) figuras.push({ archivo, ...(f.etiqueta ? { etiqueta: f.etiqueta } : {}) });
        }
        reactivos.push(figuras.length ? { ...r, figuras } : r);
      }
      Object.assign(base, {
        origen: "ia",
        importada: { archivos: originales, ...(limpia.omitidas.length ? { omitidas: limpia.omitidas } : {}) },
        prompt: indicaciones || undefined,
        recursosReactivos: recursos.length ? recursos : undefined,
        instruccionesAlumno: limpia.instrucciones,
        criterios: [],
        reactivos,
        paginas: 1,
        idioma: base.idioma ?? idioma,
      });
    } catch (e) {
      console.error(e);
      borrarCarpeta(`actividades/${id}`);
      if (e instanceof ErrorImportar) {
        const motivo = {
          tipo: `No se acepta ${e.nombre}: sube PDF, fotos (JPG, PNG) o Word`,
          invalido: `${e.nombre} no se pudo leer`,
          paginas: `El examen tiene demasiadas páginas (máximo 20)`,
          vacio: "No se encontraron páginas en el examen",
        }[e.clave];
        return Response.json({ error: motivo }, { status: 400 });
      }
      if (e instanceof ErrorArchivos) return Response.json({ error: `No se pudo guardar el audio ${e.nombre ?? ""}`.trim() }, { status: 400 });
      return Response.json({ error: e instanceof ErrorIA ? e.message : "No se pudieron cargar los reactivos del examen." }, { status: 502 });
    }
  } else if (modo === "manual") {
    // Creación manual: solo la estructura (secciones); el contenido y los reactivos se arman a mano
    // en el editor (/profesor/actividades/[id]/manual). No usa IA ni créditos.
    const estructura = String(form.get("estructura") ?? "").trim().slice(0, 4000);
    if (!estructura) return Response.json({ error: "Escribe la estructura de la actividad: una sección por renglón" }, { status: 400 });
    const instruccionesActividad = leerInstruccionesActividad(form.get("instruccionesActividad"));
    Object.assign(base, {
      origen: "ia",
      manual: { estructura, secciones: seccionesDeEstructura(estructura, titulo) },
      instruccionesActividad,
      instruccionesAlumno: [],
      criterios: [],
      reactivos: [],
      paginas: 1,
      idioma: base.idioma ?? detectarIdioma(`${titulo}\n${estructura}`),
    });
  } else if (modo === "secuencia") {
    const peticion = String(form.get("peticion") ?? "").trim().slice(0, 4000);
    if (peticion.length < 10) return Response.json({ error: "Escribe qué quieres que aprendan (al menos 10 caracteres)" }, { status: 400 });
    const recursosTexto = String(form.get("recursos") ?? "").trim().slice(0, 2000);
    const enfoque = leerEnfoque(form.get("enfoque"));
    const fases = leerFases(form.get("fases"));
    const minutos = leerMinutosClase(form.get("minutos"));
    const instruccionesActividad = leerInstruccionesActividad(form.get("instruccionesActividad"));
    const idioma = (esIdioma(idiomaElegido) ? idiomaElegido : detectarIdioma(`${titulo}\n${peticion}`)) ?? "es";
    const rotulos = diccionarioDe(idioma).secuencia.rotulos;
    try {
      const secuencia = await generarSecuencia(
        { titulo, materia: grupo.materia, peticion, recursos: recursosTexto, enfoque, momentos: rotulos.momentos[enfoque], fases, minutos, formato: base.formato ?? "manuscrita", temario: temarioComoTexto(temario) || undefined },
        { profesorId: profesor.id, actividadId: id, precision: base.precisionDiseno, idioma, variante },
      );
      const secciones = secuenciaASecciones(secuencia, { formato: base.formato ?? "manuscrita", total: base.sinPuntaje ? 100 : (base.escala ?? 100), enfoque, rotulos });
      const { reactivos, recursos } = compilarManual(secciones, temario?.temas?.[0] ?? "");
      Object.assign(base, {
        origen: "ia",
        manual: { estructura: estructuraDeSecciones(secciones), secciones },
        secuencia: { peticion, recursos: recursosTexto, enfoque, fases, minutos, generadaEn: new Date().toISOString() },
        instruccionesActividad,
        instruccionesAlumno: [],
        criterios: [],
        reactivos,
        recursosReactivos: recursos.length ? recursos : undefined,
        paginas: base.formato === "plataforma" ? 1 : paginasEstimadas(reactivos, instruccionesActividad ? [instruccionesActividad] : []),
        idioma: base.idioma ?? idioma,
      });
    } catch (e) {
      console.error(e);
      return Response.json({ error: e instanceof ErrorIA ? e.message : "No se pudo generar la secuencia didáctica." }, { status: 502 });
    }
  } else if (modo === "contenido") {
    // Contenido simplificado: material para consultar (texto, archivo o video) y, si se piden,
    // preguntas de comprensión de opción múltiple que se califican al instante (1 intento).
    const archivos = form.getAll("anexos").filter((f): f is File => f instanceof File && f.size > 0);
    const instruccionesEscritas = renglonesInstrucciones(String(form.get("instruccionesAlumno") ?? "").slice(0, 6000));
    let anexos;
    try {
      anexos = (await guardarArchivosContenido(archivos, `actividades/${id}/anexos`, MAX_ANEXOS)).anexos;
    } catch (e) {
      borrarCarpeta(`actividades/${id}`);
      if (e instanceof ErrorArchivos) {
        const motivo = { cantidad: `Máximo ${MAX_ANEXOS} archivos`, tipo: `No se acepta el archivo ${e.nombre}`, tamano: `${e.nombre} es demasiado grande`, total: "Los archivos juntos son demasiado grandes", invalido: `${e.nombre} no se pudo leer` }[e.clave];
        return Response.json({ error: motivo }, { status: 400 });
      }
      throw e;
    }
    if (!anexos.length && !instruccionesEscritas.length) {
      borrarCarpeta(`actividades/${id}`);
      return Response.json({ error: "Anexa el material o escribe el texto para el alumno" }, { status: 400 });
    }
    const idioma = (esIdioma(idiomaElegido) ? idiomaElegido : detectarIdioma(`${titulo}\n${instruccionesEscritas.join("\n")}`)) ?? "es";
    const tc = diccionarioDe(idioma).contenido;
    const cantidad = leerPreguntasComprension(form.get("comprension"), form.get("preguntasComprension"));
    // Con preguntas siempre hay calificación (si eligió "sin puntos", sobre 100).
    const escala = cantidad && base.sinPuntaje ? 100 : (base.escala ?? 100);
    const instruccionesAlumno = instruccionesEscritas.length ? instruccionesEscritas : [cantidad ? tc.instruccionesCuestionario : tc.instruccionesMaterial];
    let preguntas: ReturnType<typeof cuestionarioContenido> = [];
    if (cantidad) {
      try {
        const material = await materialParaIA(anexos.map((a) => ({ ruta: a.ruta, nombre: a.nombre })));
        if (!hayQueLeer(material) && !instruccionesEscritas.length) {
          borrarCarpeta(`actividades/${id}`);
          return Response.json({ error: "Para las preguntas de comprensión anexa material que se pueda leer (PDF, Word, PowerPoint, Excel o imágenes)" }, { status: 400 });
        }
        const redactadas = await preguntasComprension(
          { titulo, materia: grupo.materia, cantidad, material, texto: instruccionesEscritas.join("\n") },
          { profesorId: profesor.id, actividadId: id, precision: base.precisionDiseno, idioma, variante },
        );
        preguntas = cuestionarioContenido(titulo, redactadas, escala === 10 ? 10 : 100, cantidad);
      } catch (e) {
        console.error(e);
        borrarCarpeta(`actividades/${id}`);
        return Response.json({ error: e instanceof ErrorIA ? e.message : "No se pudieron redactar las preguntas de comprensión." }, { status: 502 });
      }
      if (!preguntas.length) {
        borrarCarpeta(`actividades/${id}`);
        return Response.json({ error: "No se pudieron redactar las preguntas de comprensión." }, { status: 502 });
      }
    }
    Object.assign(base, {
      origen: "contenido",
      contenido: { anexos, entrega: "digital", ...(preguntas.length ? { comprension: preguntas.length } : {}) },
      instruccionesAlumno,
      paginas: 1,
      escala,
      ...camposContenidoSimple(preguntas),
      idioma: base.idioma ?? idioma,
    });
  } else {
    return Response.json({ error: "Elige cómo crear la actividad" }, { status: 400 });
  }

  modificar((db) => {
    db.actividades.unshift(base);
  });
  // Detonador de actividades: si ya está publicada, el aviso al grupo sale enseguida.
  after(() => enviarDetonadores().catch((e) => console.error("Detonador de actividades", e)));
  return Response.json({ id, siguiente: base.manual ? `/profesor/actividades/${id}/manual` : `/profesor/actividades/${id}/hoja` });
}

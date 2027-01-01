import type { HistorialModelos, SeleccionModelo } from "./modelo-adaptativo";
// Modelo de datos de la plataforma. Cuando exista la API (FastAPI), estos
// tipos deben coincidir con los esquemas que devuelva el backend.

export type TipoReactivo =
  | "verdadero_falso"
  | "opcion_multiple"
  | "relacion_columnas"
  | "parentesis"
  | "desarrollo"
  | "abierto"
  // Solo en actividades en plataforma (el alumno responde en la app):
  | "seleccion_multiple"
  | "numerica"
  | "si_no"
  | "orden"
  | "relacion_imagenes"
  | "seleccion_imagenes"
  // Llenar los espacios de un texto ("La capital de Francia es ______ (1)."): se califica por código.
  | "completar"
  // El alumno anexa un archivo (documento, presentación, hoja de cálculo, imagen, audio o video)
  // que califica la IA o el profesor (`Actividad.archivosCalifica`).
  | "carga_archivo";

/**
 * Cómo responde el alumno: "manuscrita" (hoja impresa que entrega con fotos, lo de siempre) o
 * "plataforma" (responde los reactivos en su vista de la app, web o celular).
 */
export type FormatoActividad = "manuscrita" | "plataforma";

/** Imagen de un reactivo en plataforma (dibujo en SVG) con su descripción para la IA y la accesibilidad. */
export interface ImagenReactivo {
  svg: string;
  descripcion: string;
  /** Foto o imagen que subió el profesor (Creación manual): ruta guardada; si la hay, se muestra en lugar del SVG. */
  archivo?: string;
}

/**
 * Respuesta del alumno a un reactivo en plataforma. `seleccion`: letras elegidas (opción,
 * selección múltiple, imágenes), la secuencia elegida (orden), "V"/"F" o "Sí"/"No", o la letra
 * elegida para cada elemento de la columna A (relaciones). `texto`: respuesta escrita o numérica.
 * `archivos`: fotos o archivos del desarrollo (rutas relativas a la carpeta de datos).
 */
export interface RespuestaPlataforma {
  numero: number;
  texto?: string;
  seleccion?: string[];
  archivos?: string[];
  /**
   * Páginas que la IA revisa de los archivos (evidencia digital de una actividad de contenido:
   * un PDF cuenta sus páginas, un Word, Excel o PowerPoint cuenta uno, el audio y el video no
   * cuentan). Sin valor, una por archivo.
   */
  paginas?: number;
  /** Nombres originales de los archivos de evidencia digital, en el orden de `archivos`. */
  nombres?: string[];
}

export type Confianza = "alta" | "media" | "baja";

/** Paso esperado dentro de un reactivo de desarrollo (datos, ecuación, resultado...). */
export interface PasoRubrica {
  nombre: string;
  /** Peso del paso dentro del reactivo, de 0 a 1. Los pesos de un reactivo suman 1. */
  peso: number;
  /** Etapa del Modelo CREAR que evidencia el paso (la fija el profesor; sin valor, la sugiere el código). */
  etapaCrear?: EtapaCrear;
}

export interface Reactivo {
  numero: number;
  tipo: TipoReactivo;
  enunciado: string;
  /** Respuesta correcta para reactivos cerrados, o resultado final para desarrollos. */
  respuesta: string;
  /** El profesor marcó a mano la respuesta correcta (paso Solución): la IA no la cambia. */
  claveManual?: boolean;
  puntos: number;
  tema: string;
  habilidad: string;
  pagina: number;
  pasos?: PasoRubrica[];
  /** Líneas de la solución del profesor, una por paso (solo desarrollos). */
  solucionPasos?: string[];
  /** Posición vertical aproximada del reactivo en su página (0 = arriba, 1 = abajo). */
  y?: number;
  /** Opciones impresas (opción múltiple), por ejemplo "a) 9.8 m/s²". */
  opciones?: string[];
  /** Columnas impresas para relación de columnas o paréntesis. */
  columnaA?: string[];
  columnaB?: string[];
  /** Renglones de espacio para responder (desarrollo y abiertos). */
  lineas?: number;
  /** Dibujo esquemático en SVG que ilustra el ejercicio (se muestra a la derecha del texto). */
  ilustracion?: string;
  /** Dónde va el dibujo: a la derecha del texto (por defecto) o abajo, más grande (gráficas). */
  ubicacionIlustracion?: "derecha" | "abajo";
  /** Imágenes con letra (a, b, c…) para relacionar o seleccionar (solo en plataforma). */
  imagenes?: ImagenReactivo[];
  /** Llena el espacio: cuántos espacios numerados tiene el enunciado. */
  espacios?: number;
  /** Respuesta numérica: margen aceptado (±) en las mismas unidades; sin valor, 1 % del resultado. */
  tolerancia?: number;
  /** Etapa del Modelo CREAR que evidencia el reactivo (la fija el profesor; sin valor, la sugiere el código). */
  etapaCrear?: EtapaCrear;
  /**
   * Carga de archivo que se responde grabando la voz (grabadora del navegador). La califica el
   * profesor: el audio no va a la IA.
   */
  grabacion?: boolean;
  /**
   * Recurso de la actividad que acompaña al reactivo (audio, texto de lectura o imagen), por su id
   * en `Actividad.recursosReactivos`. Los reactivos seguidos con el mismo recurso se muestran juntos debajo
   * de él (reactivos cargados a plataforma desde un examen).
   */
  recurso?: string;
  /** Imágenes recortadas del documento original que acompañan al enunciado (con su letra o rótulo). */
  figuras?: FiguraReactivo[];
}

/** Imagen recortada del examen original que acompaña a un reactivo cargado a plataforma. */
export interface FiguraReactivo {
  /** Ruta relativa a la carpeta de datos (actividades/<id>/recursos/...). */
  archivo: string;
  /** Rótulo que se muestra debajo ("a", "Foto 1"…); vacío si no lleva. */
  etiqueta?: string;
}

/** Clase de recurso de una actividad cargada a plataforma. */
export type TipoRecurso = "audio" | "lectura" | "imagen" | "contenido";

/**
 * Recurso que comparten varios reactivos: el audio que se escucha, el texto que se lee o la imagen
 * que se observa antes de contestar. Sale de "Cargar reactivos a plataforma".
 */
export interface RecursoActividad {
  id: string;
  tipo: TipoRecurso;
  titulo: string;
  /** Lectura: texto del documento solo si llegó como texto (con recorte no se transcribe). Audio: indicación. */
  texto?: string;
  /** Audio o video que subió el profesor (ruta relativa a la carpeta de datos). */
  archivo?: string;
  /** Nombre original del audio o video. */
  nombre?: string;
  clase?: ClaseArchivo;
  /** Imagen recortada del documento (la lectura tal como venía, o la imagen del recurso). */
  imagen?: string;
  /** Recortes que siguen a `imagen` cuando la lectura ocupa varias páginas del examen. */
  imagenesExtra?: string[];
  /** "contenido" (creación manual): bloques de texto, fórmulas, tablas, imágenes, videos, archivos y ligas. */
  bloques?: BloqueManual[];
}

/** Clase de bloque del editor de "Creación manual". */
export type TipoBloqueManual = "titulo" | "texto" | "ecuacion" | "tabla" | "imagen" | "video" | "archivo" | "liga" | "recuadro" | "reactivo";

/** Color del recuadro (secuencia didáctica: «Para empezar a pensar», «Objetivo», «Predice»…). */
export type ColorRecuadro = "ambar" | "azul" | "verde" | "morado" | "gris";

/**
 * Bloque del editor de "Creación manual". Los de contenido se muestran tal cual al alumno (en la
 * hoja impresa y en la plataforma); los de tipo "reactivo" se vuelven reactivos de la actividad.
 */
export interface BloqueManual {
  id: string;
  tipo: TipoBloqueManual;
  /** Título, texto (con $…$ para fórmulas y **negritas**), LaTeX de la ecuación, pie de imagen o texto de la liga. */
  texto?: string;
  /** Video (YouTube, Vimeo o enlace directo) o liga externa: solo http(s). */
  url?: string;
  /** Imagen, video o documento subido (ruta relativa a la carpeta de datos). */
  archivo?: string;
  nombre?: string;
  clase?: ClaseArchivo;
  /** Tabla: renglones de celdas; el primero es el encabezado. */
  tabla?: string[][];
  /** Recuadro: rótulo en mayúsculas («PARA EMPEZAR A PENSAR», «PREDICE») y su color. */
  etiqueta?: string;
  color?: ColorRecuadro;
  /** Reactivo que arma el profesor (se numera y se pasa a `Reactivo` al guardar). */
  reactivo?: ReactivoManual;
}

/** Reactivo tal como lo arma el profesor en el editor de "Creación manual". */
export interface ReactivoManual {
  tipo: TipoReactivo;
  enunciado: string;
  puntos: number;
  /** Opción múltiple, selección múltiple y orden (en el orden correcto, para "orden"). */
  opciones?: string[];
  /** Índices de las opciones correctas (opción y selección múltiple). */
  correctas?: number[];
  /** Relación de columnas: cada elemento con su pareja. Relación con imágenes: la pareja es una imagen (archivo) y `b` su descripción. */
  pares?: { a: string; b: string; archivo?: string; nombre?: string }[];
  /** Llena el espacio: el enunciado lleva las respuestas entre corchetes ("es [París]"); alternativas con "|". */
  /** V/F ("V" o "F"), sí/no ("Sí" o "No"), numérica (el número) y abiertos o desarrollos (respuesta esperada). */
  respuesta?: string;
  /** Numérica: margen aceptado (±). */
  tolerancia?: number;
  /** Abiertos y desarrollos en la hoja impresa: renglones de espacio para responder. */
  lineas?: number;
}

/** Enfoque de la secuencia didáctica: define los momentos de trabajo de cada fase. */
export type EnfoqueSecuencia = "simulador" | "indagacion" | "problemas" | "lectura";

/** Lo que guarda una actividad creada como "Secuencia didáctica". */
export interface SecuenciaGuardada {
  peticion: string;
  recursos: string;
  enfoque: EnfoqueSecuencia;
  fases: number;
  minutos: number;
  generadaEn: string;
}

/** Sección de la estructura de una actividad de "Creación manual". */
export interface SeccionManual {
  id: string;
  titulo: string;
  /** Lo que el profesor planeó para la sección (guía del editor; no se imprime). */
  guia?: string;
  bloques: BloqueManual[];
}

export interface Alumno {
  matricula: string;
  nombre: string;
  correo: string;
  /** Fecha (ISO) del último correo con el código del curso para pagar su membresía. */
  codigoEnviado?: string;
}

export interface Grupo {
  id: string;
  /** Profesor dueño del curso. */
  profesorId?: string;
  /** Código del curso (ej. FIS-3B7K): el profesor lo comparte y con él el alumno activa su licencia. */
  codigo?: string;
  nombre: string;
  materia: string;
  ciclo: string;
  /** Color de la tarjeta en el panel (clave de la paleta en lib/colores). */
  color?: string;
  /**
   * Versión de la imagen ilustrativa de la tarjeta (se sube en el engrane; archivo en
   * grupos/<id>/imagen.webp). Sin valor, la tarjeta muestra solo el degradado del color.
   */
  imagen?: string;
  alumnos: Alumno[];
  /** Ponderación de cada tipo de actividad para la nota final del curso. */
  planEvaluacion?: PlanEvaluacion;
  /**
   * Porcentaje de la nota final que aportan las actividades autoasignadas por los alumnos
   * (0 a 100). Sin valor, 0 %: no cuentan hasta que el profesor lo ajuste.
   */
  pesoAutoestudio?: number;
  /**
   * Fecha (ISO) en que el profesor archivó el curso. Archivado no aparece en su panel ni al crear
   * actividades; no se borra nada y puede desarchivarlo en Configuración.
   */
  archivado?: string;
  /**
   * Fechas (AAAA-MM-DD) en que empieza y termina el curso. Delimitan cuándo se pueden agendar
   * asesorías y qué asesorías cuentan en el resumen del curso. Sin valor, no hay límite.
   */
  inicio?: string;
  fin?: string;
  /**
   * Asignatura (temario) enlazada al curso, elegida al crearlo o con el lápiz de la tarjeta.
   * "" = el profesor eligió "Sin asignatura". Sin valor (cursos anteriores), la asignatura se
   * deduce de las actividades o del nombre de la materia.
   */
  asignaturaId?: string;
  /**
   * Horario de clase del curso: días y horas de cada sesión. Con él y las fechas del curso se
   * generan las sesiones de la lista de asistencia (ver lib/asistencia).
   */
  horario?: ClaseHorario[];
  /** Frecuencia del horario: 1 = cada semana (por omisión), 2 = cada dos semanas. */
  cadaSemanas?: 1 | 2;
  /**
   * Detonador de actividades: avisos automáticos a los alumnos al publicar cada actividad y un día
   * antes de su entrega, por tipo de actividad (ver lib/detonadores). Sin valor, ambos encendidos.
   */
  detonadores?: DetonadoresCurso;
  /**
   * Periodos de evaluación del curso (1 a 4), en orden y sin traslaparse. Cada actividad cuenta en
   * el periodo de su fecha de entrega y la nota final suma la de cada periodo por su porcentaje
   * (ver lib/periodos-evaluacion). Sin valor o con uno solo, el curso se califica completo.
   */
  periodos?: PeriodoEvaluacion[];
  /**
   * true en el "Curso Demo 01": curso de demostración con alumnos ficticios (sin correo) y datos de
   * ejemplo de cada herramienta, para que el profesor nuevo explore la plataforma (ver lib/curso-demo).
   */
  demo?: boolean;
}

/** Un periodo de evaluación del curso (parcial, bimestre, trimestre…). */
export interface PeriodoEvaluacion {
  /** Fechas AAAA-MM-DD en que empieza y termina. */
  inicio: string;
  fin: string;
  /** Porcentaje de la nota final que aporta (los del curso suman 100). */
  porcentaje: number;
}

/** Qué avisos automáticos manda el detonador para un tipo de actividad. */
export interface ReglaDetonador {
  /** Aviso al publicarse la actividad (su fecha de alta). */
  publicacion: boolean;
  /** Recordatorio un día antes de la fecha de entrega (solo a quien no ha entregado). */
  recordatorio: boolean;
}

/** Configuración del detonador de actividades de un curso. */
export interface DetonadoresCurso {
  /** Interruptor general del curso. */
  activo: boolean;
  /** Regla de los tipos que no tienen una propia (y de las actividades sin tipo). */
  general: ReglaDetonador;
  /** Regla propia de cada tipo de actividad (etiqueta en minúsculas → regla). */
  porTipo?: Record<string, ReglaDetonador>;
}

/** Una clase del horario semanal del curso. */
export interface ClaseHorario {
  /** Día de la semana, 1 = lunes … 7 = domingo. */
  dia: number;
  /** Minutos desde las 0:00. `fin` no se incluye. */
  inicio: number;
  fin: number;
}

/** Peso de un tipo de actividad (etiqueta) en la nota final. "" es el de las actividades sin etiqueta. */
export interface PesoTipo {
  etiqueta: string;
  porcentaje: number;
}

/** Plan de evaluación del curso: porcentaje de cada tipo de actividad (suman 100). */
export interface PlanEvaluacion {
  /** Instrucciones que escribió el profesor (si el plan se generó con IA). */
  instrucciones?: string;
  pesos: PesoTipo[];
  /** Notas de la IA sobre cómo interpretó las instrucciones. */
  notas?: string;
  actualizadoEn: string;
}

export type EstadoActividad =
  | "esperando_entregas"
  | "rubrica_pendiente"
  | "evaluando"
  | "en_revision"
  | "publicada";

export interface CriterioEvaluacion {
  nombre: string;
  /** Porcentaje de la calificación (0-100); 0 si el profesor no lo indicó. */
  porcentaje: number;
  descripcion: string;
  /**
   * Números de los reactivos a los que aplica (por ejemplo, un criterio del ejercicio 2 solo
   * califica el reactivo 2). Sin valor o vacío: aplica a todos los reactivos abiertos.
   */
  reactivos?: number[];
  /** Etapa del Modelo CREAR que evidencia el criterio (la fija el profesor; sin valor, la sugiere el código). */
  etapaCrear?: EtapaCrear;
}

export type OrigenActividad = "ia" | "escaneada" | "contenido";

/** Clase de archivo que se anexa o entrega en una actividad de contenido. */
export type ClaseArchivo = "pdf" | "word" | "excel" | "ppt" | "audio" | "video" | "imagen";

/** Archivo que el profesor anexa a una actividad de contenido (se ve con el previsualizador). */
export interface AnexoContenido {
  /** Ruta relativa a la carpeta de datos. */
  ruta: string;
  /** Nombre original del archivo. */
  nombre: string;
  clase: ClaseArchivo;
  bytes: number;
}

/** Cómo entrega el alumno una actividad de contenido. */
export type EntregaContenido = "manuscrita" | "digital";

/**
 * Actividad de contenido: el profesor comparte material (PDF, Word, Excel, PowerPoint, audio o
 * video) con instrucciones, y el alumno entrega a mano (fotos) o con evidencia digital.
 */
export interface ContenidoActividad {
  anexos: AnexoContenido[];
  entrega: EntregaContenido;
  /**
   * Preguntas de comprensión de opción múltiple que se agregaron (reactivos 2 en adelante). Con
   * ellas la actividad se responde en la app: las preguntas las califica el código y la tarea se
   * sube como evidencia (fotos si es a mano).
   */
  comprension?: number;
}

/** Escala de calificación: sobre 100 (por defecto en actividades nuevas) o sobre 10. */
export type Escala = 10 | 100;

export interface Actividad {
  id: string;
  /** Escala en la que se muestran las calificaciones; sin valor, sobre 10 (actividades anteriores). */
  escala?: Escala;
  /** Color del renglón en la vista del curso (clave de la paleta en lib/colores). */
  color?: string;
  /** Etiqueta para agrupar: Tarea, Actividad, Quiz, Examen, Ensayo u otra que escriba el profesor. */
  etiqueta?: string;
  /** Unidad y temas del syllabus de la asignatura que cubre la actividad. */
  temario?: TemarioActividad;
  /** Cómo responde el alumno; sin valor, manuscrita (actividades anteriores). */
  formato?: FormatoActividad;
  /** Cómo se creó: generada con IA o cargada desde un escaneo del profesor. */
  origen?: OrigenActividad;
  /** Lo que pidió el profesor para generar la actividad con IA. */
  prompt?: string;
  /** Actividad de contenido: material anexo y tipo de entrega del alumno. */
  contenido?: ContenidoActividad;
  /**
   * "Cargar reactivos a plataforma": los reactivos salieron de un examen que subió el profesor
   * (PDF, fotos o Word). Se guardan los archivos originales; no se regenera con un prompt.
   */
  importada?: { archivos: string[]; omitidas?: string[] };
  /**
   * "Creación manual": la estructura que escribió el profesor y las secciones que arma a mano en el
   * editor. Al guardar, el código las vuelve `reactivos` y `recursosReactivos` ("contenido").
   */
  manual?: { estructura: string; secciones: SeccionManual[] };
  /**
   * "Secuencia didáctica": lo que pidió el profesor y la secuencia que redactó la IA. El contenido
   * y los reactivos se guardan en `manual` (se editan en el editor de "Creación manual").
   */
  secuencia?: SecuenciaGuardada;
  /** Audios, lecturas e imágenes que acompañan a los reactivos (ver `Reactivo.recurso`). */
  recursosReactivos?: RecursoActividad[];
  /** Instrucciones para el alumno que van impresas en la hoja. */
  instruccionesAlumno?: string[];
  /**
   * "Instrucciones para la actividad" que escribe el profesor en el alta: se imprimen después del
   * nombre y la matrícula del alumno (hoja, PDF y ficha web), con la tipografía de la actividad.
   */
  instruccionesActividad?: string;
  /**
   * Tarea, Actividad y Ensayo: qué permite la entrega del alumno (cargar un archivo PDF, tomar
   * foto de su hoja). Sin valor, ambas.
   */
  entregaPermite?: { archivo: boolean; foto: boolean };
  /** Quién califica los reactivos de carga de archivo: la IA (sin valor) o el profesor. */
  archivosCalifica?: "profesor";
  /** Quiz y Examen: tipos de reactivo elegidos en el alta (sin valor, la IA los combina). */
  tiposReactivo?: string[];
  /**
   * Modalidad "Equipo": un integrante entrega por todos con las matrículas o correos de sus
   * compañeros, y la calificación y los comentarios se aplican a todos. Sin valor, individual.
   */
  enEquipo?: boolean;
  /** Fecha y hora (ISO) del alta de la actividad; las anteriores a este campo no la tienen. */
  creadaEn?: string;
  /** Escaneo de la actividad en blanco (rutas relativas a la carpeta de datos). */
  archivos?: string[];
  /** Condiciones que dio el profesor para que la IA resolviera la actividad. */
  condicionesSolucion?: string;
  /** Versión anterior de la hoja, para deshacer la última edición con IA. */
  hojaAnterior?: { instruccionesAlumno?: string[]; criterios?: CriterioEvaluacion[]; reactivos: Reactivo[]; rubricaConfirmada?: boolean; versiones?: VersionActividad[] };
  /**
   * Versiones B, C… de la hoja (la A es la actividad misma): los mismos reactivos con otros
   * valores numéricos (o ejercicios nuevos del mismo tema, ver `tipoVersiones`) y su propia
   * solución. Todas se califican con la misma rúbrica.
   */
  versiones?: VersionActividad[];
  /**
   * Cómo se escriben las versiones B, C…: "valores" (sin valor) cambia solo los valores numéricos;
   * "nuevos" escribe ejercicios distintos inspirados en el mismo tema, con el mismo tipo de
   * reactivo, dificultad y rúbrica.
   */
  tipoVersiones?: TipoVersiones;
  /** true si la solución la generó la IA en lugar de escanearla. */
  solucionIA?: boolean;
  /**
   * Páginas que la solución con IA agrega después de la hoja (por ejemplo los diagramas de V(x)
   * y M(x)), cuando las condiciones del profesor las piden.
   */
  paginasSolucion?: PaginaSolucion[];
  /** true en las actividades de ejemplo (sin fotos reales; se dibujan en SVG). */
  demo?: boolean;
  /** Indicaciones del profesor para la IA. */
  instrucciones?: string;
  /** Imágenes de la solución del profesor (rutas relativas a la carpeta de datos). */
  solucion?: string[];
  rubricaConfirmada?: boolean;
  /** Última vez que el profesor reeditó la rúbrica con entregas ya evaluadas (ISO). */
  rubricaEditadaEn?: string;
  /**
   * true si la actividad no requiere solución (ensayos, producciones escritas, análisis): se valora
   * la composición escrita (contenido, coherencia y elementos lingüísticos) con los criterios.
   */
  sinSolucion?: boolean;
  /**
   * true si la rúbrica es sin puntaje: solo se marcan aciertos y elementos a corregir, sin
   * calificación ni puntos (adecuado para producciones escritas).
   */
  sinPuntaje?: boolean;
  /**
   * Idioma de la actividad (código de la app: es, en, fr...): en él van la hoja, la rúbrica, la
   * retroalimentación y las recomendaciones. Sin valor (actividades anteriores), se detecta del texto.
   */
  idioma?: string;
  /** País de la variante del idioma (p. ej. "AR" para español de Argentina); sin valor, la predeterminada. */
  variante?: string;
  /** true si el profesor suspendió las entregas: el QR no recibe actividades hasta que las reanude. */
  entregasSuspendidas?: boolean;
  /** Avisos automáticos del detonador que ya salieron (o se omitieron) para esta actividad (ISO). */
  avisosAuto?: { publicacion?: string; recordatorio?: string };
  /**
   * Cómo se corrige sobre la hoja: "margen" (marca en el procedimiento y comentario al costado
   * derecho, lo predeterminado) o "subrayado" (subraya lo que hay que corregir y comenta encima,
   * ideal para producciones escritas).
   */
  estiloCorreccion?: EstiloCorreccion;
  /** Videos y lecturas (Khan Academy, YouTube, OpenStax) por tema, compartidos por todo el grupo. */
  recursos?: RecursosActividad;
  /**
   * Motor y esfuerzo para evaluar esta actividad, elegidos en ella (solo valen para ella); sin valor,
   * el de Configuración para su formato (evaluación manuscrita o en plataforma).
   */
  precision?: PrecisionIA;
  /** Modelo y esfuerzo para diseñar esta actividad, elegidos en su alta; sin valor, el de Configuración. */
  precisionDiseno?: PrecisionIA;
  /** Selección adaptativa del modelo que evalúa esta actividad (muestra, análisis y modelo elegido). */
  seleccionModelo?: SeleccionModelo;
  /** Criterios de evaluación con su porcentaje, tomados de las indicaciones del profesor. */
  criterios?: CriterioEvaluacion[];
  /** Recomendaciones del profesor a seguir al evaluar. */
  recomendaciones?: string[];
  grupoId: string;
  titulo: string;
  descripcion: string;
  fechaAplicacion: string; // ISO yyyy-mm-dd
  /** Desde cuándo ven los alumnos la actividad en su panel (ISO). Sin valor: desde que se crea. */
  visibleDesde?: string;
  /** Desde cuándo se reciben entregas (ISO). Sin valor: desde el alta. */
  envioDesde?: string;
  /** Hasta cuándo se reciben entregas (ISO). Sin valor: sin cierre. */
  envioHasta?: string;
  /** Desde cuándo ven los alumnos sus resultados (ISO). Sin valor: en cuanto el profesor los aprueba. */
  resultadosDesde?: string;
  paginas: number;
  estado: EstadoActividad;
  reactivos: Reactivo[];
  /**
   * Solo en plataforma: minutos para responder desde que el alumno abre la actividad (timer de
   * actividad). Sin valor, sin límite.
   */
  tiempoMinutos?: number;
  /**
   * Intentos que tiene el alumno (1 a 5). Cada intento nuevo trae la siguiente versión (A, B, C…),
   * así que con versiones no hay más intentos que versiones (no se repite un ejercicio ya
   * contestado). En manuscrita solo hay intentos con versiones. Los reactivos de falso/verdadero y
   * sí/no tienen un solo intento en plataforma. Sin valor, 1.
   */
  intentos?: number;
}

/** Cómo se escriben las versiones B, C… de una actividad. */
export type TipoVersiones = "valores" | "nuevos";

/** Un intento anterior de una actividad (lo que respondió y cómo se calificó). */
export interface IntentoPrevio {
  version?: string;
  respuestas: RespuestaPlataforma[];
  /** Manuscrita: fotos de las hojas de ese intento. */
  imagenes?: string[];
  resultados: ResultadoReactivo[];
  entregadaEn?: string;
  evaluadaEn?: string;
}

export type EstiloCorreccion = "margen" | "subrayado";

/** Lo que cambia en un reactivo de otra versión: el texto impreso y su solución. */
export interface ReactivoVersion {
  numero: number;
  enunciado: string;
  opciones?: string[];
  columnaA?: string[];
  columnaB?: string[];
  ilustracion?: string;
  /** Respuesta correcta de esta versión (vacía hasta preparar la solución). */
  respuesta: string;
  solucionPasos?: string[];
}

/** Tramo de una gráfica: la expresión en x vale de `desde` a `hasta`. */
export interface TramoGrafica {
  desde: number;
  hasta: number;
  expresion: string;
}

/** Gráfica de la solución: la IA da los tramos y el código la evalúa y la dibuja. */
export interface GraficaSolucion {
  titulo: string;
  ejeX: string;
  ejeY: string;
  tramos: TramoGrafica[];
  /** Valores que se rotulan sobre la gráfica (máximos, cambios de tramo…). */
  puntos: { x: number; etiqueta: string }[];
}

/** Página extra de la solución, con texto (LaTeX entre $…$) y gráficas. */
export interface PaginaSolucion {
  titulo: string;
  texto: string[];
  graficas: GraficaSolucion[];
}

export interface VersionActividad {
  /** Letra impresa en la hoja: B, C, D… */
  letra: string;
  reactivos: ReactivoVersion[];
  /**
   * Reactivos cuya solución no coincidió con una segunda resolución independiente: el profesor
   * debe revisarlos. "otra" es la respuesta de la segunda resolución.
   */
  revisar?: { numero: number; otra: string }[];
}

/** Fragmento subrayado en la hoja del alumno con su comentario (estilo "subrayado"). */
export interface Subrayado {
  pagina: number;
  /** Altura de la línea de texto (0 arriba, 1 abajo). */
  y: number;
  /** Inicio y fin del fragmento (0 izquierda, 1 derecha). */
  x0: number;
  x1: number;
  comentario: string;
}

export interface ResultadoReactivo {
  numero: number;
  puntosObtenidos: number;
  /** Lo que la IA leyó en la hoja del alumno. */
  respuestaLeida: string;
  confianza: Confianza;
  comentario: string;
  /** Dónde está el reactivo en la hoja del alumno, para dibujar la marca. */
  /** x: posición horizontal de la respuesta (0 izquierda, 1 derecha). */
  ubicacion?: { pagina: number; y: number; x?: number };
  /** Para desarrollos: fracción lograda de cada paso (0 a 1), en el orden de la rúbrica. */
  pasos?: number[];
  /** Para abiertos con criterios de la actividad: fracción lograda de cada criterio (0 a 1). */
  criterios?: number[];
  /** Fragmentos a corregir, subrayados sobre la hoja (estilo "subrayado"). */
  subrayados?: Subrayado[];
  /**
   * Dónde está en la hoja cada elemento de la rúbrica del reactivo (pasos o criterios), en el
   * mismo orden que `puntosPorElemento`: ahí se dibuja su numeral (1.1, 1.2…).
   */
  ubicacionesElementos?: UbicacionElemento[];
  /**
   * Reactivos cerrados con varios renglones (relación, paréntesis): dónde está cada respuesta del
   * alumno, en el orden de la clave. Ahí se dibuja la paloma o el tache con la letra correcta.
   */
  ubicacionesIncisos?: UbicacionInciso[];
  /**
   * Producciones escritas en plataforma (texto largo): errores subrayados en el texto del alumno y,
   * por cada elemento de la rúbrica (mismo orden que `puntosPorElemento`), dónde se ve (o null).
   */
  marcasTexto?: { errores: TramoTexto[]; elementos: ({ inicio: number; fin: number } | null)[] };
}

/** Fragmento del texto que escribió el alumno: posiciones de carácter (fin exclusivo) y la nota. */
export interface TramoTexto {
  inicio: number;
  fin: number;
  comentario: string;
}

/** Respuesta de un renglón; si se elige una palabra de un conjunto, también dónde está la correcta. */
export interface UbicacionInciso extends UbicacionElemento {
  xCorrecta?: number;
  yCorrecta?: number;
}

export interface UbicacionElemento {
  pagina: number;
  /** De 0 arriba a 1 abajo. En los elementos de la rúbrica con `x0`, la línea base del renglón. */
  y: number;
  /** De 0 izquierda a 1 derecha. En los elementos de la rúbrica, el final de la expresión. */
  x: number;
  /** Inicio de la expresión que evidencia el elemento (para subrayarla si tiene error). */
  x0?: number;
}

export type EstadoEntrega = "sin_entregar" | "entregada" | "evaluada" | "aprobada";

export interface Entrega {
  actividadId: string;
  matricula: string;
  estado: EstadoEntrega;
  paginasRecibidas: number;
  resultados: ResultadoReactivo[];
  positivos: string[];
  mejoras: string[];
  /** Fotos de las hojas del alumno, en orden (rutas relativas a la carpeta de datos). */
  imagenes?: string[];
  /** Respuestas en la app (actividades en plataforma), una por reactivo contestado. */
  respuestas?: RespuestaPlataforma[];
  /** Versión de la hoja que respondió el alumno (A, B, C…); sin valor, la A. */
  version?: string;
  /** Intentos anteriores (actividades en plataforma con más de un intento), del primero al último. */
  intentosPrevios?: IntentoPrevio[];
  entregadaEn?: string;
  /** Hora de la primera entrega; los reenvíos de los primeros minutos la conservan. */
  primeraEntregaEn?: string;
  evaluadaEn?: string;
  /**
   * Modelo y esfuerzo con que la IA evaluó la entrega la última vez; `respaldo` si Haiku no dio
   * respuesta y se pasó a Sonnet 5.5 bajo.
   */
  /**
   * Modelo que evaluó la entrega. `respaldo`: Haiku no dio respuesta y pasó a Sonnet. `adaptativo`:
   * "muestra" si fue parte de la muestra de calibración (evaluada con los tres modelos; queda la de
   * Opus) o "subida" si el modelo elegido dudó y la entrega subió al siguiente. `reforzada`: algún
   * reactivo salió con confianza baja y se re-evaluó sola con el modelo superior.
   */
  modeloEvaluacion?: PrecisionIA & { respaldo?: boolean; adaptativo?: "muestra" | "subida"; reforzada?: boolean };
  /** Último error de evaluación, si lo hubo. */
  error?: string;
  /**
   * Desde cuándo la evaluación espera créditos: el profesor se quedó sin saldo. La app la reanuda
   * sola en cuanto vuelve a tener saldo (compra, ajuste del administrador o renovación).
   */
  esperaCreditos?: string;
  /**
   * Calificación que el profesor escribió en el cuaderno, en la escala de la actividad.
   * Si existe, reemplaza a la calculada con los puntos de los reactivos.
   */
  calificacionManual?: number;
  /**
   * Calificación del último caso equivalente que resolvió el alumno (perfil CREAR), en la escala de
   * la actividad. Reemplaza a la calculada; la escrita a mano por el profesor tiene prioridad.
   */
  calificacionCaso?: number;
  /** Hora en que empezó la evaluación automática (mientras está en curso). */
  evaluandoDesde?: string;
  /** Recomendaciones de estudio: videos sugeridos y ejercicios de repaso con su respuesta. */
  estudio?: RecomendacionesEstudio;
  /** PDF corregido final (ruta relativa a la carpeta de datos); al archivarlo se borran las fotos. */
  pdf?: string;
  /** Cuándo se archivó la entrega (fotos borradas, queda solo el PDF). */
  archivadaEn?: string;
  /** Actividad en equipo, entrega principal: matrículas de los compañeros (sin el que entregó). */
  equipo?: string[];
  /** Actividad en equipo, copia de un compañero: matrícula de quien entregó por el equipo. */
  equipoDe?: string;
  /** Intentos adicionales que el alumno ganó con el premio "Segunda oportunidad" (ver lib/logros). */
  intentosExtra?: number;
}

export interface VideoSugerido {
  titulo: string;
  /** Texto para buscar el video en YouTube (la IA no inventa enlaces). */
  busqueda: string;
}

export interface EjercicioRepaso {
  tema: string;
  enunciado: string;
  /** Solo la respuesta final, sin procedimiento. */
  respuesta: string;
}

/** Material de estudio con enlace real (lo encontró la búsqueda web; la IA no inventa enlaces). */
export interface RecursoEstudio {
  tipo: "khan" | "video" | "openstax";
  titulo: string;
  url: string;
  /** Canal, libro o sitio, por ejemplo "Khan Academy en Español" o "Cálculo volumen 1 · 3.3". */
  fuente: string;
}

export interface RecursosActividad {
  generadoEn: string;
  /** Por tema de la rúbrica. */
  temas: Record<string, RecursoEstudio[]>;
}

export interface RecomendacionesEstudio {
  temas: string[];
  videos: VideoSugerido[];
  ejercicios: EjercicioRepaso[];
  generadoEn: string;
}

/** Una consulta al chat de Pascal: quién, cuándo y cuánto costó. No guarda la pregunta ni la respuesta. */
export interface ConsultaPascal {
  alumnoId: string;
  grupoId: string;
  fecha: string;
  creditos: number;
}

export interface Movimiento {
  profesorId?: string;
  fecha: string;
  concepto: string;
  cantidad: number;
}

/** Tipo de usuario de una cuenta. El administrador es un profesor con correo en ADMIN_CORREOS. */
export type TipoUsuario = "alumno" | "profesor" | "administrador";

export interface Profesor {
  id: string;
  /** Profesor (editor de actividades) o administrador. */
  tipo: "profesor" | "administrador";
  nombre: string;
  correo: string;
  /** scrypt: "sal:hash" en hexadecimal. Nunca la contraseña en claro. */
  contrasena: string;
  creadoEn: string;
  /** Preferencias del profesor (rangos de calificación y precisión de la IA). */
  config?: ConfiguracionProfesor;
  /** Términos y avisos de privacidad aceptados al crear la cuenta. */
  aceptacion?: AceptacionLegal;
  /** Guía de primer ingreso encendida (true) o apagada (false); sin dato, depende de la fecha de alta (ver lib/guia.ts). */
  guiaActiva?: boolean;
}

/** Versión de los textos legales que aceptó una cuenta y cuándo (ISO, UTC). */
export interface AceptacionLegal {
  version: string;
  fecha: string;
}

/** Motor de IA: Rápido (Haiku), Medio (Sonnet) o Preciso (Opus). */
export type MotorIA = "rapido" | "medio" | "preciso";
/** Uso de la IA con modelo propio en Configuración. */
export type UsoModelo = "diseno" | "manuscrita" | "plataforma" | "pascal";
/** Esfuerzo de razonamiento del motor. */
export type EsfuerzoIA = "bajo" | "medio" | "alto";

export interface PrecisionIA {
  motor: MotorIA;
  esfuerzo: EsfuerzoIA;
}

/** Límite inferior (sobre 100) de cada nivel; Bajo va de 0 al límite de Medio. */
export interface RangosCalificacion {
  medio: number;
  alto: number;
  superior: number;
}

export interface ConfiguracionProfesor {
  rangos?: RangosCalificacion;
  /** Motor predeterminado anterior (una sola barra); ya no se usa para elegir el modelo. */
  motor?: MotorIA;
  /** Esfuerzo elegido para cada motor. */
  esfuerzos?: Partial<Record<MotorIA, EsfuerzoIA>>;
  /** Modelo y esfuerzo de la IA para cada uso: diseño, evaluación manuscrita o en plataforma y asistente Pascal. */
  modelos?: Partial<Record<UsoModelo, PrecisionIA>>;
  /**
   * Selección adaptativa del modelo de evaluación (encendida si no es false): una muestra de entregas
   * se evalúa con Haiku, Sonnet y Opus y el resto con el más barato que iguala a Opus.
   */
  evaluacionAdaptativa?: boolean;
  /** Modelo que eligió la selección adaptativa en actividades anteriores, por tipo de actividad. */
  historialModelos?: HistorialModelos;
  /** Idioma de la interfaz ("es", "en", "fr", "de", "ja", "pt" o "zh"). */
  idioma?: string;
  /** Versión del logo propio (fecha en que se subió); sin ella se usa el de iEureka eskola. */
  logo?: string;
  /** Color de cada clase de tipo de actividad (clase → clave de la paleta); sin valor, el predeterminado. */
  coloresTipo?: Record<string, string>;
}

/** Cuenta del alumno: entra con su correo y su clave de acceso para ver solo sus resultados. */
export interface CuentaAlumno {
  id: string;
  tipo: "alumno";
  correo: string;
  nombre: string;
  matricula: string;
  /** scrypt: "sal:hash" en hexadecimal. */
  contrasena: string;
  creadoEn: string;
  /** Términos y avisos de privacidad aceptados al crear la cuenta. */
  aceptacion?: AceptacionLegal;
  /** Color que el alumno eligió para la tarjeta de cada curso (id del grupo → clave de la paleta). */
  colores?: Record<string, string>;
  /** Cursos que el alumno archivó (id del grupo → fecha ISO). Solo los oculta de su propia vista. */
  archivados?: Record<string, string>;
  /** Guía de primer ingreso encendida (true) o apagada (false); sin dato, depende de la fecha de alta (ver lib/guia.ts). */
  guiaActiva?: boolean;
}

/** Sesión abierta. Se guarda solo el hash SHA-256 del token de la cookie. */
/** Enlace para recuperar la contraseña. Se guarda solo el hash SHA-256 del token del correo. */
export interface Recuperacion {
  hash: string;
  tipo: "profesor" | "alumno";
  cuentaId: string;
  vence: string;
}

export interface Sesion {
  token: string;
  expira: string;
  /** Sesión de profesor. */
  profesorId?: string;
  /** Sesión de alumno (cuenta con correo y clave de acceso). */
  alumnoId?: string;
}

/** Para qué se llamó a la IA (para el panel de administración). */
export type TipoConsumoIA =
  | "evaluacion"
  | "rubrica"
  | "generar"
  | "editar"
  | "resolver"
  | "estudio"
  | "recursos"
  | "plan"
  | "temario"
  | "relaciones"
  | "autoestudio"
  | "autoestudio_evaluar"
  | "instrucciones"
  | "proyecto_rubrica"
  | "proyecto_evaluar"
  | "perfil_ruta"
  | "pascal_chat"
  | "planeacion"
  | "planeacion_unidad"
  | "comprension"
  | "importar";

/** Tokens que gastó una llamada a la IA. No guarda textos ni datos del alumno. */
export interface ConsumoIA {
  fecha: string;
  tipo: TipoConsumoIA;
  profesorId?: string;
  actividadId?: string;
  modelo: string;
  entrada: number;
  salida: number;
  cacheLectura: number;
  cacheEscritura: number;
  /** false si la IA respondió pero la respuesta no sirvió (rechazo, incompleta o mal formada). */
  ok: boolean;
}

/** Tema de una unidad del temario, con sus subtemas. */
export interface TemaAsignatura {
  nombre: string;
  subtemas: string[];
}

export interface UnidadAsignatura {
  nombre: string;
  temas: TemaAsignatura[];
}

/** Syllabus de una asignatura del profesor: unidades, temas y subtemas. */
export interface Asignatura {
  id: string;
  profesorId: string;
  nombre: string;
  /** Nivel o grado (por ejemplo "2.º de secundaria"). */
  nivel?: string;
  unidades: UnidadAsignatura[];
  /** Cómo se cargó: archivo (PDF, Word o txt), texto pegado o generado con IA. */
  origen: "archivo" | "texto" | "ia";
  creadaEn: string;
  actualizadaEn: string;
  /** Temas o subtemas afines entre sí (para el mapa), por su clave "Unidad › Tema › Subtema". */
  relaciones?: RelacionTemario[];
}

export interface RelacionTemario {
  a: string;
  b: string;
  /** Por qué se relacionan, en pocas palabras. */
  motivo?: string;
}

/** Ruta de estudio que arma el alumno en el mapa del temario. */
export interface RutaAlumno {
  alumnoId: string;
  asignaturaId: string;
  /** Claves de los temas y subtemas, en el orden de la ruta. */
  nodos: string[];
  /** "valoracion": ruta preliminar que se armó sola con la valoración inicial (el alumno aún no la cambia). */
  origen?: "valoracion" | "optimizada";
  actualizadaEn: string;
}

/** Temas del syllabus que cubre una actividad. */
export interface TemarioActividad {
  asignaturaId: string;
  unidad: string;
  /** Temas y subtemas elegidos, con su texto. */
  temas: string[];
  /**
   * Si la actividad es el examen (o quiz) de certificación de la unidad: el alumno la certifica
   * cuando su calificación liberada llega al mínimo, en porcentaje.
   */
  certificacion?: { minimo: number };
}

/** Respuestas del alumno a "Mi nivel de conocimiento y uso de las herramientas de la unidad…". */
export type NivelConocimiento = "avanzado" | "bueno" | "basico" | "apoyo" | "sin_idea";

/** Valoración inicial que hace el alumno al empezar un curso: su nivel en cada unidad. */
export interface ValoracionInicial {
  alumnoId: string;
  grupoId: string;
  /** Matrícula con que el alumno aparece en el curso (para la vista del profesor). */
  matricula: string;
  asignaturaId: string;
  /** Nivel por nombre de unidad. */
  niveles: Record<string, NivelConocimiento>;
  creadaEn: string;
  actualizadaEn: string;
}

export interface BaseDeDatos {
  version: 1 | 2 | 3;
  profesores: Profesor[];
  cuentasAlumno: CuentaAlumno[];
  sesiones: Sesion[];
  /** Enlaces vigentes para recuperar la contraseña. */
  recuperaciones?: Recuperacion[];
  grupos: Grupo[];
  actividades: Actividad[];
  entregas: Entrega[];
  movimientos: Movimiento[];
  /** Consumo de tokens de la IA, el más reciente al final. */
  consumoIA?: ConsumoIA[];
  /** Asignaturas (syllabus) de los profesores. */
  asignaturas?: Asignatura[];
  /** Rutas de estudio de los alumnos en el mapa de cada asignatura. */
  rutas?: RutaAlumno[];
  /** Valoraciones iniciales de los alumnos (base de su ruta de aprendizaje). */
  valoraciones?: ValoracionInicial[];
  /** Tiempo que cada alumno tiene abierta cada actividad (para las analíticas de avance). */
  tiempos?: TiempoActividad[];
  /** Visitas de cada alumno a las actividades de su curso, por día (frecuencia de acceso). */
  accesos?: AccesoActividad[];
  /** Tiempo de cada alumno en la plataforma por día, sin importar la página (ver lib/tiempo-plataforma). */
  tiempoPlataforma?: TiempoPlataforma[];
  /** Actividades que cada alumno se asignó a sí mismo (generadas con IA). */
  autoactividades?: Autoactividad[];
  /** Consultas al chat de Pascal (solo para el límite diario y el cobro: sin el texto). */
  consultasPascal?: ConsultaPascal[];
  /** Licencias de alumno por curso (ver lib/licencias). */
  licencias?: Licencia[];
  /** Proyectos (retos) por etapas con evaluación de varios profesores (ver lib/proyectos). */
  proyectos?: Proyecto[];
  /** Evidencias que entregan los alumnos o equipos en cada etapa de un proyecto. */
  entregasProyecto?: EntregaProyecto[];
  /** Evaluaciones de cada profesor evaluador, una por etapa y alumno o equipo. */
  evaluacionesProyecto?: EvaluacionProyecto[];
  /** iEureka planner: actividades del plan de trabajo de cada equipo de un proyecto (ver lib/planner). */
  planner?: TareaPlanner[];
  /** Avisos (mensajes) de cada curso entre el profesor y sus alumnos (ver lib/avisos). */
  avisos?: Aviso[];
  /** Agenda semanal de cada profesor: clases, comida, reuniones y franjas de asesoría. */
  agendas?: AgendaProfesor[];
  /** Asesorías que los alumnos agendan con su profesor (ver lib/asesorias). */
  asesorias?: Asesoria[];
  /** Eventos que profesores y alumnos dan de alta en su calendario, con invitados. */
  eventosCalendario?: EventoCalendario[];
  /** Consentimientos informados para construir el perfil de aprendizaje (ver lib/perfil). */
  consentimientosPerfil?: ConsentimientoPerfil[];
  /** Aplicaciones de la prueba de Stroop: al inicio y al final de cada semestre (ver lib/perfil/stroop). */
  stroop?: AplicacionStroop[];
  /** Modelo CREAR adaptado por el profesor a la disciplina de cada curso. */
  modelosCrear?: ModeloCrearCurso[];
  /** Planeaciones didácticas con IA de cada profesor (ver lib/planeacion). */
  planeaciones?: Planeacion[];
  /** Plantillas CREAR con nombre que guardó cada profesor para usarlas en sus cursos. */
  plantillasCrear?: PlantillaCrearProfesor[];
  /** Cada intento del alumno en una actividad o en sus casos equivalentes (ver lib/perfil/intentos). */
  intentosPerfil?: IntentoActividad[];
  /** Movimientos de la bolsa de créditos de cada alumno (ver lib/perfil/bolsa). */
  movimientosAlumno?: MovimientoAlumno[];
  /** Compras de paquetes de créditos del alumno en la tienda. */
  comprasCreditos?: CompraCreditos[];
  /** Reflexiones del profesor por unidad y al cierre del curso (perfil CREAR, etapa 3). */
  reflexionesPerfil?: ReflexionPerfil[];
  /** Rutas de mejora redactadas con IA para cada alumno y curso. */
  rutasMejora?: RutaMejora[];
  /** Listas de asistencia tomadas, una por sesión de clase (ver lib/asistencia). */
  asistencias?: RegistroAsistencia[];
  /** Insignias, puntos y premios de cada curso (ver lib/logros). */
  logros?: LogrosCurso[];
  /** Ajustes generales que fija el administrador (ver lib/cuentas-admin). */
  plataforma?: AjustesPlataforma;
}

/** Ajustes generales de la plataforma que cambia el administrador. */
export interface AjustesPlataforma {
  /** Créditos de prueba (experimentación) que recibe cada profesor nuevo al registrarse. */
  creditosPrueba?: number;
}

// ---------- Asistencia ----------

/** Asistencia (verde), falta (rojo) o retardo (amarillo). */
export type EstadoAsistencia = "asistencia" | "falta" | "retardo";

export interface MarcaAsistencia {
  matricula: string;
  estado: EstadoAsistencia;
}

/** Lista de asistencia de una sesión de clase (fecha y hora de inicio). */
export interface RegistroAsistencia {
  grupoId: string;
  /** AAAA-MM-DD. */
  fecha: string;
  /** Minutos desde las 0:00 en que empieza la sesión. */
  inicio: number;
  fin: number;
  marcas: MarcaAsistencia[];
  /** Cómo se tomó: a mano o con el QR que escanean los alumnos (y luego revisada por el profesor). "foto" solo aparece en listas viejas: el reconocimiento facial se eliminó. */
  metodo: MetodoAsistencia;
  /** Alumnos que se registraron solos con el QR de la sesión, con la hora (ISO) en que lo escanearon. */
  qr?: RegistroQr[];
  actualizadoEn: string;
}

export type MetodoAsistencia = "manual" | "foto" | "qr";

export interface RegistroQr {
  matricula: string;
  hora: string;
}

// ---------- Agenda del profesor y asesorías ----------

/**
 * Qué hay en una franja de la agenda: actividades que la bloquean (clase, comida, proyecto,
 * reunión u otra) o "asesoria", la franja en que el profesor puede atender alumnos. "libre" solo
 * se usa en un bloque de una fecha para quitar, esa semana, lo que trae la agenda de cada semana.
 */
export type TipoBloque =
  | "clase"
  | "comida"
  | "proyecto"
  | "reunion"
  | "evento"
  | "vacaciones"
  | "otro"
  | "personal"
  | "asesoria"
  | "libre"
  | "asueto";

/** Bloque de la agenda: se repite cada semana (con `dia`) o es de una sola fecha (con `fecha`). */
export interface BloqueAgenda {
  tipo: TipoBloque;
  /** Día de la semana, 1 = lunes … 5 = viernes (bloque que se repite cada semana). */
  dia?: number;
  /** Fecha AAAA-MM-DD (bloque de una sola vez; manda sobre el de cada semana). */
  fecha?: string;
  /** Minutos desde las 0:00 (múltiplos de 30). `fin` no se incluye. */
  inicio: number;
  fin: number;
  /** Nota corta (ej. "Física 3° B", "Junta de academia"). Solo la ve el profesor. */
  titulo?: string;
  /**
   * Fechas (AAAA-MM-DD) en que vale un bloque de cada semana; sin ellas, siempre. Por omisión son
   * las del curso, para que la clase de un curso no aparezca antes ni después de él.
   */
  desde?: string;
  hasta?: string;
  /** Curso al que pertenece el bloque (por ejemplo, su clase). Sus alumnos lo ven en "Hoy". */
  grupoId?: string;
  /** Id de la etiqueta propia del profesor (tipo "personal"). */
  etiqueta?: string;
  /**
   * "Actividad común": se publica en el calendario de los alumnos (los del curso del bloque o, sin
   * curso, los de todos los cursos del profesor).
   */
  comun?: boolean;
}

/** Etiqueta que crea el profesor para su agenda ("Personalizar"). */
export interface EtiquetaAgenda {
  id: string;
  nombre: string;
  /** Clave del color (ver COLOR_ETIQUETA en el editor). */
  color: string;
}

export interface AgendaProfesor {
  profesorId: string;
  bloques: BloqueAgenda[];
  /** Etiquetas propias del profesor. */
  etiquetas?: EtiquetaAgenda[];
  /** País de los asuetos oficiales (ISO, ej. "MX"); sin valor, el de su IP o México. */
  pais?: string;
  /** false si el profesor apagó los asuetos oficiales (por omisión están activos). */
  asuetos?: boolean;
  actualizadaEn: string;
}

/** Quién participa en un evento del calendario: un profesor (por su cuenta) o un alumno de un curso. */
export type ParticipanteEvento =
  | { tipo: "profesor"; id: string }
  | { tipo: "alumno"; grupoId: string; matricula: string };

/** Invitado a un evento: si ya vio la invitación y si dijo que no va. */
export type InvitadoEvento = ParticipanteEvento & {
  /** Ya vio la invitación (o el último cambio); hasta entonces cuenta en el aviso del Calendario. */
  visto?: boolean;
  /** Quitó el evento de su calendario. */
  rechazado?: boolean;
};

/**
 * Evento que un profesor o un alumno da de alta en su calendario (una sesión, reunión, estudio en
 * equipo…). Aparece en el calendario de quien lo crea y en el de sus invitados.
 */
export interface EventoCalendario {
  id: string;
  /** Quien lo creó; un alumno se guarda con su cuenta (puede no ser de ningún curso). */
  creador: { tipo: "profesor"; id: string } | { tipo: "alumno"; id: string };
  titulo: string;
  tipo: "reunion" | "clase" | "proyecto" | "evento" | "otro";
  /** Fecha AAAA-MM-DD y horas (minutos desde las 0:00, hora del centro de México). */
  fecha: string;
  inicio: number;
  fin: number;
  /** Curso al que pertenece (de ahí salen los invitados). */
  grupoId?: string;
  nota?: string;
  lugar?: string;
  invitados: InvitadoEvento[];
  creadoEn: string;
  actualizadoEn: string;
}

export type EstadoAsesoria = "agendada" | "realizada" | "no_asistio" | "cancelada";

/** Asesoría que un alumno pide en una franja libre de su profesor. */
export interface Asesoria {
  id: string;
  grupoId: string;
  profesorId: string;
  matricula: string;
  alumnoId?: string;
  /** Fecha AAAA-MM-DD y hora de inicio (minutos desde las 0:00, hora del centro de México). */
  fecha: string;
  inicio: number;
  /** Minutos agendados (30 o 60). */
  duracion: number;
  /** Tema a abordar. */
  tema: string;
  /** Motivo de la asesoría (ej. terminar un problema, entrevista de explicación, problema de equipo). */
  motivo?: string;
  /** Avances o contexto que escribe el alumno. */
  comentarios: string;
  estado: EstadoAsesoria;
  creadaEn: string;
  /** Lo que el profesor anota de la reunión: lo revisado y las acciones tomadas. */
  revisado?: string;
  acuerdos?: string;
  /** Minutos que duró de verdad (si el profesor lo ajusta); si no, cuenta `duracion`. */
  duracionReal?: number;
  cerradaEn?: string;
  canceladaPor?: "alumno" | "profesor";
  /** Idioma en que el alumno la pidió (para el recordatorio). */
  idioma?: string;
  /** Cuándo salió el recordatorio de la mañana (ISO). */
  recordatorio?: string;
  /** Cuándo el alumno le cambió la fecha o la hora (ISO). */
  reprogramadaEn?: string;
  /** false mientras el profesor no la ve en su calendario (aviso en el ícono de Calendario). */
  vistaProfesor?: boolean;
}

// ---------- Avisos (mensajes) por curso ----------

/**
 * A quién va un aviso: todo el grupo, un equipo (de un proyecto del curso), uno o varios alumnos
 * elegidos, o el profesor del curso (cuando lo envía un alumno).
 */
export type DestinoAviso =
  | { tipo: "grupo" }
  | { tipo: "equipo"; proyectoId: string; equipoId: string; nombre: string }
  | { tipo: "alumnos"; matriculas: string[] }
  | { tipo: "profesor" };

/** Quién escribió el aviso. */
export type AutorAviso = { tipo: "profesor"; profesorId: string } | { tipo: "alumno"; matricula: string; alumnoId?: string };

/** Resultado del aviso por correo a los destinatarios. */
export interface CorreosAviso {
  enviados: number;
  fallidos: number;
  /** Destinatarios sin correo registrado en la lista del curso. */
  sinCorreo: number;
  /** true si el servidor no tiene correo configurado (SMTP): no se envió ninguno. */
  sinConfigurar?: boolean;
}

/** Mensaje dentro de un curso, con texto y anexos (archivos, imágenes o video). */
export interface Aviso {
  id: string;
  grupoId: string;
  autor: AutorAviso;
  destino: DestinoAviso;
  /**
   * Matrículas de los alumnos a quienes llegó, fijadas al enviarlo (un alumno que entra después al
   * curso no ve los avisos anteriores). Vacío si el aviso es para el profesor.
   */
  destinatarios: string[];
  asunto: string;
  texto: string;
  anexos: AnexoContenido[];
  enviadoEn: string;
  /** Quién ya lo abrió y cuándo (ISO): la matrícula de cada alumno, o "profesor". */
  leidos: Record<string, string>;
  /** Aviso al que responde (opcional). */
  respondeA?: string;
  correos?: CorreosAviso;
  /** Aviso que mandó la app sola (por ejemplo, el recordatorio de una asesoría). */
  automatico?: boolean;
}

// ---------- Proyectos (retos) con evaluación de varios profesores ----------

/**
 * Tipo de evaluación de una etapa del proyecto: avance de reporte (documento), presentación oral
 * grupal, entrevista oral individual o demostración del proyecto.
 */
export type TipoEtapaProyecto = "reporte" | "oral_grupal" | "entrevista" | "demostracion";

/** Elemento de la rúbrica de una etapa, con la descripción de cada nivel de desempeño. */
export interface CriterioProyecto {
  id: string;
  nombre: string;
  descripcion: string;
  /** Peso del elemento en la calificación de la etapa (los de una etapa suman 100). */
  porcentaje: number;
  /** Qué se observa en cada nivel, del más alto al más bajo (en el orden de los niveles de la etapa). */
  niveles: string[];
}

/**
 * Nivel de desempeño de la rúbrica de una etapa, con su rango de puntaje (porcentaje del elemento,
 * de 0 a 100). Al evaluar se elige el nivel y luego los puntos dentro de su rango.
 */
export interface NivelProyecto {
  nombre: string;
  min: number;
  max: number;
}

/** Entregable de una etapa: un espacio donde el alumno sube su evidencia y la comenta. */
export interface EntregableProyecto {
  id: string;
  nombre: string;
  descripcion: string;
}

/** Etapa (fase o avance) del proyecto, con su rúbrica y su peso en la calificación final. */
export interface EtapaProyecto {
  id: string;
  nombre: string;
  tipo: TipoEtapaProyecto;
  /** Qué debe hacer y entregar el alumno o el equipo. */
  instrucciones: string;
  /** Fecha en que empieza la etapa (ISO yyyy-mm-dd). */
  fechaInicio?: string;
  /** Fecha de entrega o de presentación (ISO yyyy-mm-dd). */
  fecha?: string;
  /** Entregables de la etapa; sin ellos, la evidencia se sube en un solo espacio. */
  entregables?: EntregableProyecto[];
  /** Niveles de desempeño de la rúbrica, del más alto al más bajo; sin ellos, los de NIVELES_RUBRICA. */
  niveles?: NivelProyecto[];
  /** Peso de la etapa en la calificación final del proyecto (las etapas suman 100). */
  peso: number;
  /** true si la etapa se evalúa por equipo (cada integrante recibe la calificación del equipo). */
  porEquipo: boolean;
  /** true si el alumno o el equipo sube evidencia (documento, presentación, audio o video). */
  conEvidencia: boolean;
  criterios: CriterioProyecto[];
  /** Prompt con que el profesor pidió a la IA la rúbrica de la etapa (se conserva para pedir cambios). */
  promptRubrica?: string;
  /**
   * Profesores (ids) que evalúan esta etapa, de entre los evaluadores del proyecto; sin lista, todos.
   * La calificación de la etapa es el promedio de los asignados que terminaron.
   */
  evaluadores?: string[];
  /** Cuándo se cerró la etapa: desde entonces el alumno ve su calificación y la retroalimentación. */
  cerradaEn?: string;
}

export interface EquipoProyecto {
  id: string;
  nombre: string;
  matriculas: string[];
}

export interface Proyecto {
  id: string;
  grupoId: string;
  /** Profesor dueño (el del curso): arma el modelo del proyecto y cierra las etapas. */
  profesorId: string;
  titulo: string;
  /** Contexto del proyecto (situación o problema que lo origina). */
  descripcion: string;
  /** Objetivo del proyecto. */
  objetivo?: string;
  /** Habilidades y competencias que desarrolla el alumno, una por elemento. */
  competencias?: string[];
  /** Idioma del proyecto (rúbricas y textos de la IA). */
  idioma?: string;
  creadoEn: string;
  etapas: EtapaProyecto[];
  /** Otros profesores registrados que también evalúan (por su id); el dueño siempre evalúa. */
  evaluadores: string[];
  equipos: EquipoProyecto[];
}

/** Evidencia de una etapa: archivos del alumno o de su equipo. */
export interface EntregaProyecto {
  proyectoId: string;
  etapaId: string;
  /** Matrícula del alumno, o "equipo:<id>" si la etapa es por equipo. */
  sujeto: string;
  archivos: string[];
  nombres: string[];
  /** Matrícula de quien subió la evidencia. */
  matricula: string;
  entregadaEn: string;
  /** Páginas que leería la IA (un PDF sus páginas; Word, Excel, PowerPoint o imagen, una; audio y video, ninguna). */
  paginasIA?: number;
  /** Comentario del alumno sobre su evidencia (etapa sin entregables). */
  comentario?: string;
  /**
   * Evidencia por entregable (si la etapa tiene entregables): archivos y comentario del alumno de cada
   * uno. `archivos` y `nombres` juntan los de todos para el visor y la IA.
   */
  porEntregable?: EvidenciaEntregable[];
}

export interface EvidenciaEntregable {
  entregableId: string;
  archivos: string[];
  nombres: string[];
  /** Comentario del alumno sobre su evidencia. */
  comentario: string;
  entregadaEn: string;
  paginasIA?: number;
}

/** Calificación de un elemento de la rúbrica: puntaje de 0 a 100 y comentario del evaluador. */
export interface PuntajeCriterio {
  criterioId: string;
  /** 0 a 100; sin valor, el elemento no se ha calificado. */
  puntaje?: number;
  comentario: string;
}

/** Evaluación independiente de un profesor en una etapa, para un alumno o un equipo. */
export interface EvaluacionProyecto {
  proyectoId: string;
  etapaId: string;
  sujeto: string;
  evaluadorId: string;
  criterios: PuntajeCriterio[];
  /** Comentario general para el alumno. */
  comentario: string;
  /** Áreas de mejora, una por renglón. */
  mejoras: string[];
  /** true cuando el evaluador terminó: solo así cuenta en el promedio. */
  terminada: boolean;
  actualizadaEn: string;
}

// ---------- Licencias de alumno ----------

/** Duración de la licencia de un alumno en un curso. */
export type IdLicencia = "semanas5" | "semanas10" | "semestre" | "anual";

/**
 * Licencia de un alumno en un curso. La llave (IEG-XXXX-XXXX-XXXX) liga el pago al alumno y al
 * curso: viaja como referencia externa a la pasarela y vuelve en la confirmación del pago.
 */
export interface Licencia {
  llave: string;
  tipo: IdLicencia;
  alumnoId: string;
  grupoId: string;
  /** Código del curso con que el alumno se inscribió. */
  codigoCurso: string;
  /** Precio en MXN con IVA al crearla. */
  precio: number;
  semanas: number;
  /** Créditos de IA que abona al profesor del curso al pagarse. */
  creditosProfesor: number;
  estado: "pendiente" | "pagada" | "cancelada";
  creadaEn: string;
  pagadaEn?: string;
  /** Fin del acceso (ISO). */
  vence?: string;
  proveedor?: "mercadopago" | "demo" | "cortesia";
  /** Id del pago en la pasarela. */
  pagoId?: string;
}

// ---------- Actividades autoasignadas por el alumno ----------

/**
 * Tipos de actividad que el alumno puede pedirle a la IA:
 * - practica: ejercicios que se contestan en pantalla (cerrados, completar, relación y texto).
 * - manuscrita: ejercicios que resuelve a mano y sube en foto (o escritos en iPad/tableta).
 * - videos: videos de YouTube del tema y unas preguntas para comprobar lo aprendido.
 * - lectura: lectura del tema con resumen, conceptos, ecuaciones, ejemplos e ilustraciones,
 *   con fuentes de sitios educativos de alta reputación.
 * - tarjetas: tarjetas de estudio; el alumno escribe lo que recuerda y luego compara.
 */
export type TipoAutoactividad = "practica" | "manuscrita" | "videos" | "lectura" | "tarjetas";

export type TipoEjercicio =
  | "opcion"
  | "multirespuesta"
  | "verdadero_falso"
  | "completar"
  | "relacion"
  | "relacion_imagenes"
  | "texto"
  | "manuscrito"
  /** Solo el resultado numérico (lo califica el código, con tolerancia). */
  | "numerica"
  /** Resultado numérico en pantalla más la foto del procedimiento a mano. */
  | "numerica_desarrollo";

export interface EjercicioAuto {
  numero: number;
  tipo: TipoEjercicio;
  /** En "completar", cada espacio va marcado con ___ (tres guiones bajos). */
  enunciado: string;
  opciones?: string[];
  columnaA?: string[];
  columnaB?: string[];
  /** Dibujos con letra (a, b, c…) para relacionar con imágenes. */
  imagenes?: ImagenReactivo[];
  /** Dibujo de apoyo del enunciado (SVG). */
  ilustracion?: string;
  /**
   * Clave: letra ("b"), letras ("a, c"), "V"/"F", pares ("1-b, 2-a"), palabras de cada espacio
   * separadas por " | " (completar), la respuesta modelo (texto y manuscrito) o el resultado con
   * unidades (numérica y numérica con desarrollo).
   */
  respuesta: string;
  /** Margen aceptado (±) del resultado numérico; sin él, 1 % del resultado. */
  tolerancia?: number;
  /** Procedimiento modelo paso a paso (numérica con desarrollo); el alumno lo ve al terminar. */
  procedimiento?: string;
  /** Explicación breve que el alumno ve al terminar. */
  explicacion: string;
}

export interface TarjetaEstudio {
  /** Lo que se pide recordar ("¿Qué dice la segunda ley de Newton?"). */
  frente: string;
  /** La respuesta para comparar. */
  reverso: string;
  pista?: string;
}

export interface FuenteLectura {
  titulo: string;
  url: string;
  sitio: string;
}

export interface LecturaAuto {
  introduccion: string;
  /** Resumen en secciones cortas, cada una con su ilustración opcional (SVG). */
  secciones: { titulo: string; texto: string; ilustracion?: string; pie?: string }[];
  conceptos: { termino: string; definicion: string }[];
  ecuaciones: { formula: string; descripcion: string }[];
  ejemplos: { enunciado: string; solucion: string }[];
  /** Páginas de sitios educativos de alta reputación de donde sale el contenido. */
  fuentes: FuenteLectura[];
}

/** Lo que logró el alumno en un ejercicio o tarjeta (0 a 1) y lo que respondió. */
export interface ResultadoAuto {
  numero: number;
  logro: number;
  respuesta: string;
  comentario?: string;
}

export type EstadoAutoactividad = "pendiente" | "evaluando" | "completada";

export interface Autoactividad {
  id: string;
  /** Cuenta del alumno que la pidió. */
  alumnoId: string;
  grupoId: string;
  /** Matrícula con que el alumno aparece en el curso (para el cuaderno del profesor). */
  matricula: string;
  tipo: TipoAutoactividad;
  titulo: string;
  tema: string;
  /** Lo que escribió el alumno al pedirla (opcional). */
  peticion?: string;
  /** Idioma en que se generó. */
  idioma?: string;
  creadaEn: string;
  ejercicios?: EjercicioAuto[];
  tarjetas?: TarjetaEstudio[];
  lectura?: LecturaAuto;
  videos?: RecursoEstudio[];
  estado: EstadoAutoactividad;
  /** Sobre 100, calculada por código. */
  calificacion?: number;
  resultados?: ResultadoAuto[];
  /** Tiempo activo que tardó en resolverla. */
  segundos?: number;
  completadaEn?: string;
  /** Cómo se sintió al hacerla (opcional). */
  sentir?: string;
  /** Carita que eligió al terminar. */
  animo?: string;
  /** true si su comentario tiene señales de agresión, tristeza profunda, enojo o violencia. */
  alerta?: boolean;
  /** Fotos del desarrollo (ejercicios manuscritos), rutas relativas a la carpeta de datos. */
  archivos?: string[];
  /** Créditos que costó (generar y evaluar). */
  creditos?: number;
  /** Quién pagó los créditos: el profesor del curso (por omisión) o la bolsa del alumno. */
  pagadoPor?: "profesor" | "alumno";
  /** Caso equivalente de una actividad del profesor (perfil CREAR): de cuál y qué número de caso. */
  casoDe?: { actividadId: string; numero: number };
  error?: string;
}

/**
 * Tiempo que un alumno pasó con una actividad abierta (contestándola o revisando su
 * retroalimentación). Solo cuenta mientras la pestaña está visible y el alumno la usa.
 */
/**
 * Visitas de un alumno a una actividad de su curso en un día (centro de México). Una visita cuenta
 * al abrir la actividad; si vuelve antes de 30 min, sigue siendo la misma visita.
 */
export interface AccesoActividad {
  grupoId: string;
  matricula: string;
  /** Actividad del profesor o autoactividad del alumno (`propia`). */
  actividadId: string;
  propia?: boolean;
  /** AAAA-MM-DD en el centro de México. */
  dia: string;
  veces: number;
  /** Segundos activos ese día (del cronómetro de la actividad). */
  segundos: number;
  ultima: string;
  /** Visitas por franja del día (hora del centro de México): mañana 6-12, tarde 12-19, noche 19-24,
   *  madrugada 0-6. Solo en registros desde que se agregó; los anteriores no la tienen. */
  franjas?: [number, number, number, number];
}

/**
 * Tiempo de un alumno (su cuenta) en la plataforma en un día: desde que entra hasta que sale, en
 * cualquier página, mientras la pestaña está visible y la usa. Solo el conteo de segundos.
 */
export interface TiempoPlataforma {
  alumnoId: string;
  /** AAAA-MM-DD en el centro de México. */
  dia: string;
  segundos: number;
  ultima: string;
}

export interface TiempoActividad {
  actividadId: string;
  matricula: string;
  segundos: number;
  /** Segundos por hora del día (0-23, hora del centro de México). */
  porHora: number[];
  /** Segundos por día de la semana (0 domingo … 6 sábado). */
  porDia: number[];
  primeraVez: string;
  ultimaVez: string;
}

// ---------- Perfil de aprendizaje y desempeño (Modelo CREAR) ----------

/**
 * Consentimiento informado del alumno para construir su perfil de aprendizaje. Sin uno vigente
 * (versión actual y sin retirar) no se registra nada del perfil.
 */
export interface ConsentimientoPerfil {
  alumnoId: string;
  /** Versión del texto del consentimiento que aceptó (fecha de publicación). */
  version: string;
  fecha: string;
  /** true si el alumno declaró ser menor de edad: entonces también acepta su madre, padre o tutor. */
  menor: boolean;
  tutor?: { nombre: string; parentesco: string };
  /** Fecha (ISO) en que el alumno retiró el consentimiento. */
  retiradoEn?: string;
}

/** Colores de la prueba de Stroop. */
export type ColorStroop = "rojo" | "azul" | "verde" | "amarillo";

/** Un ensayo: la palabra que se mostró, el color de su tinta, lo que eligió el alumno y cuánto tardó. */
export interface EnsayoStroop {
  palabra: ColorStroop;
  tinta: ColorStroop;
  respuesta: ColorStroop;
  /** Milisegundos desde que apareció la palabra hasta la respuesta. */
  ms: number;
}

/** Resumen calculado por código a partir de los ensayos. */
export interface ResumenStroop {
  ensayos: number;
  /** Mediana del tiempo de los aciertos en ensayos congruentes (palabra y tinta iguales), en ms. */
  msCongruente: number | null;
  /** Mediana del tiempo de los aciertos en ensayos incongruentes, en ms. */
  msIncongruente: number | null;
  /** Efecto Stroop: incongruente menos congruente, en ms. */
  efectoMs: number | null;
  /** Porcentaje de errores en cada tipo de ensayo. */
  erroresCongruente: number;
  erroresIncongruente: number;
}

export type MomentoStroop = "inicio" | "fin";

/** Una aplicación de la prueba de Stroop. Vale para todos los cursos del alumno en el semestre. */
export interface AplicacionStroop {
  alumnoId: string;
  /** Semestre, por ejemplo "2026-2" (julio a diciembre de 2026). */
  semestre: string;
  momento: MomentoStroop;
  fecha: string;
  /** Curso desde el que la presentó (solo para volver a él). */
  grupoId?: string;
  /** true si el alumno pidió omitirla (por ejemplo, porque no distingue bien los colores). */
  omitida?: boolean;
  ensayos: EnsayoStroop[];
  resumen?: ResumenStroop;
}

/** Etapas del Modelo CREAR, más la transferencia a casos nuevos (abstracto extendido). */
export type EtapaCrear = "comprender" | "representar" | "estrategia" | "aplicar" | "resultado" | "transferencia";

/** Lo que el profesor define de una etapa para su disciplina. */
export interface DefinicionEtapaCrear {
  /** Elementos característicos de la disciplina que el alumno debe identificar o usar. */
  elementos: string;
  /** Qué hace el alumno en esta etapa dentro de la disciplina. */
  procesos: string;
  /** Modelos, métodos o formatos de trabajo propios del área. */
  modelos: string;
  /** Qué debe aparecer en la hoja para considerar lograda la etapa. */
  evidencias: string;
}

/** Modelo CREAR de un curso, adaptado por su profesor a la disciplina. */
export interface ModeloCrearCurso {
  grupoId: string;
  /** Plantilla de disciplina de la que partió (clave de lib/perfil/crear). */
  disciplina: string;
  etapas: Record<EtapaCrear, DefinicionEtapaCrear>;
  /** Sube en cada cambio: cada análisis guarda la versión con que se hizo. */
  version: number;
  actualizadoEn: string;
  /** Versiones anteriores, la más reciente al final. */
  anteriores?: { version: number; disciplina: string; etapas: Record<EtapaCrear, DefinicionEtapaCrear>; actualizadoEn: string }[];
}

/** Plantilla del Modelo CREAR que el profesor guardó con nombre propio ("Nuevo" en el selector). */
export interface PlantillaCrearProfesor {
  id: string;
  profesorId: string;
  nombre: string;
  etapas: Record<EtapaCrear, DefinicionEtapaCrear>;
  creadaEn: string;
  actualizadaEn: string;
}

/** De dónde viene un intento: la entrega de la actividad o un caso equivalente. */
export type OrigenIntento = "actividad" | "caso";

/**
 * Un intento del alumno, para el análisis de su trabajo: logro general y por etapa CREAR, tiempo y
 * cuándo trabajó. Nunca se sustituye: una re-evaluación de la misma entrega actualiza su registro.
 */
export interface IntentoActividad {
  alumnoId: string;
  grupoId: string;
  actividadId: string;
  origen: OrigenIntento;
  /** Entrega (su fecha de envío) o caso (id de la autoactividad) que lo produjo. */
  clave: string;
  /** 1 la entrega, 2 en adelante los casos equivalentes. */
  numero: number;
  /** Sobre 100, calculada por código. */
  calificacion: number;
  /** Logro (0-100) de cada etapa que la actividad evidencia. */
  porEtapa: Partial<Record<EtapaCrear, number>>;
  /** Nivel SOLO alcanzado (ver lib/perfil/crear). */
  nivel: string;
  /** Tiempo activo con la actividad, si se midió. */
  segundos?: number;
  /** Cuándo se entregó (ISO), con día de la semana (0 domingo) y hora (0-23) del centro de México. */
  fecha: string;
  dia: number;
  hora: number;
  /** Versión del modelo CREAR del curso con que se analizó. */
  versionModelo?: number;
}

/** Movimiento de la bolsa de créditos del alumno: consumo (negativo) o abono de una compra. */
export interface MovimientoAlumno {
  alumnoId: string;
  fecha: string;
  /** Semestre en que ocurrió ("AAAA-1" o "AAAA-2"). */
  semestre: string;
  concepto: string;
  cantidad: number;
  /** De un consumo, cuánto salió de la bolsa del semestre (el resto, de créditos comprados). */
  deBolsa?: number;
  grupoId?: string;
}

/** Compra de un paquete de créditos del alumno (múltiplos de 100, hasta 500). */
export interface CompraCreditos {
  /** Referencia que viaja a la pasarela (CRE-XXXX-XXXX-XXXX). */
  llave: string;
  alumnoId: string;
  creditos: number;
  /** MXN con IVA. */
  precio: number;
  estado: "pendiente" | "pagada" | "cancelada";
  creadaEn: string;
  pagadaEn?: string;
  proveedor?: "mercadopago" | "demo";
  pagoId?: string;
}

/** Reflexión del profesor sobre el desempeño del grupo en una unidad o al cierre del curso. */
export interface ReflexionPerfil {
  grupoId: string;
  alcance: "unidad" | "cierre";
  /** Nombre de la unidad del temario (solo en las de unidad). */
  unidad?: string;
  texto: string;
  actualizadoEn: string;
}

/** Ruta de mejora del alumno en un curso, redactada por la IA a partir de los números del perfil. */
export interface RutaMejora {
  alumnoId: string;
  grupoId: string;
  /** Versión del prompt con que se redactó (por ejemplo "ruta_mejora_v1"). */
  prompt: string;
  generadaEn: string;
  /** Quién la pidió y pagó: el alumno (de su bolsa) o el profesor (de sus créditos). */
  pedidaPor: "alumno" | "profesor";
  resumen: string;
  fortalezas: string[];
  areas: string[];
  recomendaciones: string[];
  creditos: number;
}

// ---------- Planeación didáctica con IA ----------

/** Para qué sirve cada documento que sube el profesor a la planeación. */
export type ClaseDocumentoPlaneacion = "programa" | "syllabus" | "libro" | "trabajo" | "temario";

export interface DocumentoPlaneacion {
  /** Ruta relativa a la carpeta de datos del archivo original. */
  ruta: string;
  nombre: string;
  clase: ClaseDocumentoPlaneacion;
  /** Páginas del PDF (1 en Word o texto). */
  paginas: number;
  /** Ruta del JSON con el texto de cada página (lo extrae el código, sin IA). */
  textos: string;
  /** El PDF no trae texto seleccionable (libro escaneado): la IA lo lee como documento. */
  sinTexto?: boolean;
}

/** Tipos de recurso que se cuentan en el libro de texto, por unidad. */
export type TipoRecursoLibro = "diagnostico" | "lectura" | "actividad" | "familia" | "practica" | "ejercicio";

/** Recurso del libro de texto (examen diagnóstico, lectura, actividad…) que la IA ubicó en sus páginas. */
export interface RecursoLibro {
  id: string;
  tipo: TipoRecursoLibro;
  titulo: string;
  /** Índice del tema en la unidad del temario; -1 si es de toda la unidad. */
  tema: number;
  /** Índice del subtema dentro del tema, si la IA lo reconoció (sin valor = todo el tema). */
  subtema?: number;
  /** Páginas del PDF del libro (desde 1, ambas incluidas). */
  desde: number;
  hasta: number;
  /** Cómo se contesta según el libro: a mano o en digital (plataforma). */
  formato: "manuscrita" | "plataforma";
  /** Qué pide el recurso, en pocas palabras. */
  descripcion: string;
  /** Actividad dada de alta con este recurso (no se vuelve a usar). */
  actividadId?: string;
  /** Primeras y últimas palabras del recurso en el libro (para recortar solo su texto). */
  inicio?: string;
  fin?: string;
}

/** Renglón de la tabla de planeación: un tema de la unidad con su actividad y estrategias. */
export interface FilaPlaneacion {
  /** Índice del tema en la unidad del temario. */
  tema: number;
  /** Nombre de la actividad propuesta a partir del libro de texto. */
  actividad: string;
  /** Estrategia de enseñanza (docente). */
  ensenanza: string;
  /** Estrategia de aprendizaje (alumno). */
  aprendizaje: string;
}

export interface UnidadPlaneacion {
  /** Páginas del PDF del libro que corresponden a la unidad, si hay libro. */
  paginas?: { desde: number; hasta: number };
  /** La IA ya leyó la unidad en el libro (filas y recursos listos). */
  analizada?: boolean;
  filas: FilaPlaneacion[];
  recursos: RecursoLibro[];
  /** Actividades que se dieron de alta desde esta unidad (con recurso del libro o solo con IA). */
  generadas: string[];
  /** Fechas que el profesor movió en la línea de tiempo, por "tema.subtema" (AAAA-MM-DD). */
  fechas?: Record<string, string>;
  /** Ya se pusieron al día las fechas y subtemas de sus actividades (una vez, al abrir la planeación o el curso). */
  sincronizada?: boolean;
}

export interface Planeacion {
  id: string;
  profesorId: string;
  /** Curso y asignatura que se dieron de alta con la planeación. */
  grupoId: string;
  asignaturaId: string;
  /** Lo que el profesor pidió sobre cómo leer los documentos. */
  prompt: string;
  /**
   * Tipos de actividad que se ofrecen en la columna "Actividades IA" (claves de
   * lib/catalogo-planeacion). Sin valor (planeaciones anteriores): el catálogo inicial.
   */
  catalogo?: string[];
  /** Instrucciones opcionales por tipo de actividad (sección 5 del alta), para generar las actividades. */
  instruccionesActividades?: string;
  /**
   * Lo que pidieron esas instrucciones, ya por renglón (unidad, tema, subtema) y tipo del catálogo:
   * la tabla llena con ello las cantidades y opciones de "Actividades IA". Se quita al generar la unidad.
   */
  pedidosInstrucciones?: { unidad: number; tema: number; subtema: number; tipo: string; cantidad: number; opciones: Record<string, number | string | string[]> }[];
  documentos: DocumentoPlaneacion[];
  /** Una por unidad de la asignatura, en el mismo orden. */
  unidades: UnidadPlaneacion[];
  /** Datos del encabezado (como en el formato de planeación docente). */
  programa?: string;
  nivel?: string;
  creadaEn: string;
  actualizadaEn: string;
}

// ---------- Insignias, puntos y premios del curso ----------

/**
 * Qué cuenta para avanzar en una insignia. Todas se calculan con código a partir de lo que ya pasó
 * en la plataforma, salvo `manual`, que solo otorga el profesor.
 */
export type DisparadorInsignia =
  | "entregas"
  | "puntuales"
  | "anticipadas"
  | "excelentes"
  | "perfectas"
  | "mejora"
  | "asistencias"
  | "racha_asistencia"
  | "autoestudio"
  | "pascal"
  | "asesorias"
  | "dias_activos"
  | "manual";

/** Un nivel (bronce, plata, oro, diamante) de una insignia: cuántas veces y cuántos puntos da. */
export interface NivelInsignia {
  meta: number;
  puntos: number;
}

export interface InsigniaCurso {
  id: string;
  nombre: string;
  /** Frase corta y divertida que explica cómo se gana. */
  lema: string;
  /** Clave del ícono (components/iconos-logros). */
  icono: string;
  /** Clave del color de la medalla (lib/logros COLORES_INSIGNIA). */
  color: string;
  disparador: DisparadorInsignia;
  /** Para "excelentes": calificación mínima en % (por omisión 90). */
  umbral?: number;
  /** De 1 a 4 niveles con metas crecientes. */
  niveles: NivelInsignia[];
  activa: boolean;
}

/** Acciones que dan puntos cada vez que ocurren (además de los de las insignias). */
export type EventoPuntos = "entrega" | "puntual" | "anticipada" | "excelente" | "asistencia" | "autoestudio" | "asesoria";

export type TipoPremio = "intento_extra" | "puntos_extra" | "ayudar" | "prorroga" | "comodin" | "elegir" | "reconocimiento" | "otro";

export interface PremioCurso {
  id: string;
  nombre: string;
  descripcion: string;
  icono: string;
  tipo: TipoPremio;
  /** Puntos que cuesta canjearlo. */
  costo: number;
  /** Veces que cada alumno puede canjearlo (sin valor: sin límite). */
  maxPorAlumno?: number;
  activo: boolean;
}

/** Insignia manual que el profesor otorgó a un alumno (cada otorgamiento suma 1 a su avance). */
export interface OtorgamientoInsignia {
  id: string;
  insigniaId: string;
  matricula: string;
  fecha: string;
  nota?: string;
}

/** Puntos que el profesor sumó o quitó a mano, con su motivo. */
export interface AjustePuntos {
  id: string;
  matricula: string;
  puntos: number;
  motivo: string;
  fecha: string;
}

export type EstadoCanje = "solicitado" | "entregado" | "rechazado";

/** Premio que pidió un alumno con sus puntos; el profesor lo entrega o lo rechaza (y se devuelven los puntos). */
export interface CanjePremio {
  id: string;
  premioId: string;
  matricula: string;
  /** Puntos que costó al pedirlo (aunque el profesor cambie después el precio). */
  costo: number;
  fecha: string;
  estado: EstadoCanje;
  /** "Segunda oportunidad": actividad en plataforma donde quiere el intento extra. */
  actividadId?: string;
  /** Lo que escribió el alumno (p. ej. a qué compañero quiere ayudar). */
  nota?: string;
  resueltoEn?: string;
}

/** Catálogo de insignias, reglas de puntos, premios y todo lo otorgado en un curso. */
export interface LogrosCurso {
  grupoId: string;
  /** Con false, los alumnos no ven insignias ni puntos en el curso. */
  activo: boolean;
  insignias: InsigniaCurso[];
  premios: PremioCurso[];
  puntos: Record<EventoPuntos, number>;
  otorgadas: OtorgamientoInsignia[];
  ajustes: AjustePuntos[];
  canjes: CanjePremio[];
  /** Por matrícula: insignias ("id:nivel") que el alumno ya celebró con Pascal. */
  vistas: Record<string, string[]>;
}

// ---------- iEureka planner (plan de trabajo de cada equipo de un proyecto) ----------

/** Liga a un archivo para editar en línea (OneDrive, Google Drive u otro sitio). */
export interface LigaPlanner {
  url: string;
  titulo: string;
  servicio: "onedrive" | "drive" | "otra";
}

/** Comentario del chat de una actividad del planner (para documentar mejoras). */
export interface ComentarioPlanner {
  id: string;
  /** Quién lo escribió: un alumno (por su matrícula en el curso) o un profesor (por su id). */
  rol: "alumno" | "profesor";
  autor: string;
  texto: string;
  fecha: string;
}

/** Actividad del plan de trabajo de un equipo (una barra del diagrama de Gantt). */
export interface TareaPlanner {
  id: string;
  proyectoId: string;
  equipoId: string;
  /** Nombre corto de la actividad. */
  nombre: string;
  descripcion: string;
  /** Fechas de inicio y de término (ISO yyyy-mm-dd). */
  inicio: string;
  fin: string;
  /** Matrícula del integrante responsable ("" sin asignar). */
  responsable: string;
  /** Avance de 0 a 100 (100 = terminada). */
  avance: number;
  anexos: AnexoContenido[];
  ligas: LigaPlanner[];
  comentarios: ComentarioPlanner[];
  /** Matrícula de quien la dio de alta. */
  creadaPor: string;
  creadaEn: string;
  actualizadaEn: string;
}

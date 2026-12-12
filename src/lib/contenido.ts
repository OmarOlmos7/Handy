// Actividades de contenido: el profesor anexa material (PDF, Word, Excel, PowerPoint, audio o
// video) con instrucciones, y el alumno entrega a mano (fotos) o con evidencia digital.
// Este módulo no usa nada del servidor: lo comparten el alta, el previsualizador y las rutas.
import type { Actividad, ClaseArchivo, EntregaContenido, Escala, Reactivo } from "./tipos";

/** Máximo de archivos anexos por actividad y de archivos de evidencia por entrega. */
export const MAX_ANEXOS = 10;
export const MAX_EVIDENCIAS = 5;
/** Tamaño máximo de cada archivo (los videos son los más pesados). */
export const MAX_BYTES_ARCHIVO = 100 * 1024 * 1024;
/** Tamaño máximo de todo lo que se sube de una vez (el servidor acepta 210 MB por petición). */
export const MAX_BYTES_TOTAL = 200 * 1024 * 1024;

const EXTENSIONES: Record<ClaseArchivo, string[]> = {
  pdf: ["pdf"],
  word: ["docx"],
  excel: ["xlsx"],
  ppt: ["pptx"],
  audio: ["mp3", "m4a", "wav", "ogg", "oga", "aac", "weba"],
  video: ["mp4", "m4v", "webm", "mov", "ogv"],
  imagen: ["jpg", "jpeg", "png", "webp", "gif"],
};

/** Tipo MIME de cada extensión que se sirve (para mostrarlo en el navegador). */
export const MIME: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  aac: "audio/aac",
  weba: "audio/webm",
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  ogv: "video/ogg",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

/**
 * Valor del atributo accept de los campos de archivo (anexos y evidencia digital): solo las
 * extensiones y tipos exactos que se aceptan, sin comodines como "image/*" (que dejarían pasar
 * SVG, HEIC u otros formatos que no se revisan).
 */
export const ACEPTA_ARCHIVOS = [
  ...Object.values(EXTENSIONES)
    .flat()
    .map((e) => `.${e}`),
  ...new Set(Object.values(MIME)),
].join(",");

/** Fotos de la galería o de los archivos: JPG, PNG, WebP o GIF. */
export const ACEPTA_FOTOS = ".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif";

/** Fotos o un PDF (hojas escaneadas, soluciones, procedimientos). */
export const ACEPTA_FOTOS_PDF = `${ACEPTA_FOTOS},.pdf,application/pdf`;

/**
 * Campos que abren directo la cámara (capture): se deja "image/*" porque así lo esperan todos
 * los teléfonos; la cámara siempre entrega una foto nueva y el servidor revisa su contenido.
 */
export const ACEPTA_CAMARA = "image/*";

export function extension(nombre: string): string {
  const m = nombre.toLowerCase().match(/\.([a-z0-9]+)$/);
  return m ? m[1] : "";
}

/** Clase del archivo por su extensión (o su tipo MIME); undefined si no se acepta. */
export function claseDeArchivo(nombre: string, mime = ""): ClaseArchivo | undefined {
  const ext = extension(nombre);
  for (const [clase, exts] of Object.entries(EXTENSIONES) as [ClaseArchivo, string[]][]) if (exts.includes(ext)) return clase;
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("video/")) return "video";
  if (mime === "application/pdf") return "pdf";
  if (mime.startsWith("image/")) return "imagen";
  return undefined;
}

/** Extensión con la que se guarda un archivo (la suya si se reconoce; si no, la típica de su clase). */
export function extensionParaGuardar(nombre: string, clase: ClaseArchivo): string {
  const ext = extension(nombre);
  return EXTENSIONES[clase].includes(ext) ? ext : EXTENSIONES[clase][0];
}

export const ICONO_CLASE: Record<ClaseArchivo, string> = {
  pdf: "📕",
  word: "📘",
  excel: "📗",
  ppt: "📙",
  audio: "🎧",
  video: "🎬",
  imagen: "🖼️",
};

/** true si la IA puede leer el archivo (el audio y el video los revisa el profesor). */
export function laIALee(clase: ClaseArchivo): boolean {
  return clase !== "audio" && clase !== "video";
}

/** Tamaño legible: "850 KB", "12.4 MB". */
export function tamanoLegible(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Revisa la lista de archivos antes de subirla: cantidad, clase y tamaño. Devuelve la clave del error. */
export function revisarArchivos(
  archivos: { name: string; type?: string; size: number }[],
  max: number,
): { error: "cantidad" | "tipo" | "tamano" | "total"; nombre?: string } | undefined {
  if (archivos.length > max) return { error: "cantidad" };
  for (const f of archivos) {
    if (!claseDeArchivo(f.name, f.type)) return { error: "tipo", nombre: f.name };
    if (f.size > MAX_BYTES_ARCHIVO) return { error: "tamano", nombre: f.name };
  }
  if (archivos.reduce((s, f) => s + f.size, 0) > MAX_BYTES_TOTAL) return { error: "total" };
  return undefined;
}

export function leerEntregaContenido(v: unknown): EntregaContenido {
  return v === "digital" ? "digital" : "manuscrita";
}

/** true si la actividad es de contenido. */
export function esContenido(act: Pick<Actividad, "contenido">): boolean {
  return Boolean(act.contenido);
}

/** true si la actividad de contenido se entrega con evidencia digital (en la app). */
export function esEvidenciaDigital(act: Pick<Actividad, "contenido">): boolean {
  return act.contenido?.entrega === "digital";
}

/** Separa las instrucciones escritas por el profesor en renglones (sin viñetas ni renglones vacíos). */
export function renglonesInstrucciones(texto: string): string[] {
  return texto
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/^([-•*]|\d+[.)])\s+/, ""))
    .filter(Boolean)
    .slice(0, 30);
}

/**
 * El único reactivo de una actividad de contenido: la tarea completa. Con solución es un
 * desarrollo (la solución del profesor da los pasos); sin solución, una producción abierta que
 * se valora con los criterios.
 */
export function reactivoContenido(titulo: string, instrucciones: string[], escala: Escala, sinSolucion: boolean): Reactivo {
  return {
    numero: 1,
    tipo: sinSolucion ? "abierto" : "desarrollo",
    enunciado: [titulo, ...instrucciones].join("\n").slice(0, 4000),
    respuesta: "",
    puntos: escala === 10 ? 10 : 100,
    tema: titulo.slice(0, 60),
    habilidad: "Aplicación del contenido",
    pagina: 1,
    y: 0,
    lineas: 12,
  };
}

/**
 * La rúbrica que sale de la solución del profesor puede traer varios reactivos; en una actividad
 * de contenido todo se califica como una sola tarea: sus pasos se unen (con peso según los puntos
 * de cada reactivo) y el enunciado, los puntos y el tipo se conservan.
 */
export function unirEnUnReactivo(base: Reactivo, nuevos: Reactivo[]): Reactivo {
  if (!nuevos.length) return base;
  const total = nuevos.reduce((s, r) => s + (r.puntos > 0 ? r.puntos : 1), 0);
  const pasos = nuevos.flatMap((r) => {
    const peso = (r.puntos > 0 ? r.puntos : 1) / total;
    if (r.pasos?.length) return r.pasos.map((p) => ({ nombre: p.nombre, peso: p.peso * peso }));
    return [{ nombre: (r.enunciado || r.tema || `Parte ${r.numero}`).slice(0, 80), peso }];
  });
  const varios = nuevos.length > 1;
  return {
    ...base,
    respuesta: nuevos.map((r) => (varios ? `${r.numero}) ${r.respuesta}` : r.respuesta)).join("\n").trim(),
    pasos: base.tipo === "desarrollo" ? pasos : base.pasos,
    solucionPasos: nuevos.flatMap((r) => r.solucionPasos ?? []).slice(0, 40),
    tema: base.tema || nuevos[0].tema,
    habilidad: nuevos[0].habilidad || base.habilidad,
  };
}

/** Extensión del archivo según el tipo que grabó el navegador. */
export function extensionGrabacion(mime: string): string {
  const base = mime.split(";")[0].trim().toLowerCase();
  if (base === "audio/mp4" || base === "audio/aac") return "m4a";
  if (base === "audio/ogg") return "ogg";
  return "weba";
}

/** Máximo de preguntas de comprensión de una actividad de contenido. */
export const MAX_PREGUNTAS_COMPRENSION = 10;
/** Número de preguntas que se propone al activar la opción. */
export const PREGUNTAS_COMPRENSION_INICIAL = 5;

/** Número de preguntas pedido (0 si la opción está apagada o el valor no es válido). */
export function leerPreguntasComprension(activa: unknown, cantidad: unknown): number {
  if (activa !== true && activa !== "1" && activa !== "on" && activa !== "true") return 0;
  const n = Math.round(Number(cantidad));
  return Number.isFinite(n) ? Math.max(1, Math.min(MAX_PREGUNTAS_COMPRENSION, n)) : PREGUNTAS_COMPRENSION_INICIAL;
}

/** true si la actividad de contenido se responde en la app (evidencia digital o con preguntas). */
export function seRespondeEnApp(act: Pick<Actividad, "contenido">): boolean {
  return Boolean(act.contenido && (act.contenido.entrega === "digital" || act.contenido.comprension));
}

/** true si el reactivo es la tarea de la actividad de contenido (se entrega como evidencia). */
export function esTareaContenido(r: Pick<Reactivo, "tipo">): boolean {
  return r.tipo === "desarrollo" || r.tipo === "abierto";
}

export interface PreguntaComprension {
  enunciado: string;
  opciones: string[];
  /** Índice de la opción correcta (desde 0). */
  correcta: number;
}

/**
 * Reactivos de opción múltiple con las preguntas que redactó la IA. El código limpia las opciones,
 * descarta las preguntas sin clave válida, acomoda la correcta en una letra que varía de pregunta
 * en pregunta y fija los puntos: cada pregunta vale la décima parte de la tarea.
 */
export function reactivosComprension(tarea: Reactivo, preguntas: PreguntaComprension[], max = MAX_PREGUNTAS_COMPRENSION): Reactivo[] {
  const puntos = Math.max(1, Math.round(tarea.puntos / 10));
  const salida: Reactivo[] = [];
  for (const p of preguntas) {
    if (salida.length >= max) break;
    const enunciado = String(p.enunciado ?? "").trim().slice(0, 600);
    const opciones = (p.opciones ?? []).map((o) => sinLetraOpcion(String(o ?? "")).slice(0, 300)).filter(Boolean);
    const correcta = Math.round(Number(p.correcta));
    if (!enunciado || opciones.length < 2 || !(correcta >= 0 && correcta < opciones.length)) continue;
    const limpias = opciones.slice(0, 5);
    if (correcta >= limpias.length) continue;
    const clave = limpias[correcta];
    const resto = limpias.filter((_, i) => i !== correcta);
    // La correcta va en una posición que depende del número de pregunta (a, b, c, d…).
    const lugar = salida.length % limpias.length;
    const orden = [...resto.slice(0, lugar), clave, ...resto.slice(lugar)];
    salida.push({
      numero: tarea.numero + salida.length + 1,
      tipo: "opcion_multiple",
      enunciado,
      opciones: orden.map((o, i) => `${String.fromCharCode(97 + i)}) ${o}`),
      respuesta: String.fromCharCode(97 + lugar),
      puntos,
      tema: tarea.tema,
      habilidad: "Comprensión lectora",
      pagina: 1,
    });
  }
  return salida;
}

/** Texto de la opción sin la letra que a veces trae ("b) Texto" → "Texto"). */
function sinLetraOpcion(texto: string): string {
  return texto.trim().replace(/^\(?[a-eA-E][).]\s+/, "").trim();
}

// ── Contenido simplificado (pedido de Omar, 2026-12-12) ─────────────────────────────────────────
// Sin preguntas de comprensión, la actividad de contenido es solo material para consultar (texto,
// archivo o video): no tiene solución, rúbrica, entregas ni evaluación. Con preguntas, es un
// cuestionario de opción múltiple de 1 intento que se califica al instante por código: tiene
// solución (la clave de cada pregunta) y resultados, pero no rúbrica ni entregas de evidencia.

/** Contenido solo para consultar: sin reactivos (ni tarea ni preguntas). */
export function esSoloMaterial(act: Pick<Actividad, "contenido" | "reactivos">): boolean {
  return Boolean(act.contenido) && act.reactivos.length === 0;
}

/** Contenido con preguntas de comprensión y sin tarea de evidencia: cuestionario de opción múltiple. */
export function esCuestionarioContenido(act: Pick<Actividad, "contenido" | "reactivos">): boolean {
  return Boolean(act.contenido) && act.reactivos.length > 0 && act.reactivos.every((r) => r.tipo === "opcion_multiple");
}

/** Contenido de la forma simplificada (solo material o cuestionario): sin rúbrica ni entregas de evidencia. */
export function esContenidoSimple(act: Pick<Actividad, "contenido" | "reactivos">): boolean {
  return esSoloMaterial(act) || esCuestionarioContenido(act);
}

/** Reparte la escala entre las preguntas en puntos enteros (los primeros llevan el sobrante). */
export function puntosPorPregunta(n: number, escala: number): number[] {
  if (n <= 0) return [];
  const base = Math.floor(escala / n);
  const resto = escala - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < resto ? 1 : 0)).map((p) => Math.max(1, p));
}

/**
 * Cuestionario de opción múltiple de una actividad de contenido: las preguntas que redactó la IA,
 * numeradas desde 1, con la clave acomodada por código y la escala repartida entre ellas.
 */
export function cuestionarioContenido(titulo: string, preguntas: PreguntaComprension[], escala: Escala, max = MAX_PREGUNTAS_COMPRENSION): Reactivo[] {
  const ancla: Reactivo = { ...reactivoContenido(titulo, [], escala, true), numero: 0 };
  const reactivos = reactivosComprension(ancla, preguntas, max);
  const puntos = puntosPorPregunta(reactivos.length, escala === 10 ? 10 : 100);
  return reactivos.map((r, i) => ({ ...r, numero: i + 1, puntos: puntos[i] }));
}

/** Campos de la actividad para un contenido simplificado (con o sin preguntas). */
export function camposContenidoSimple(preguntas: Reactivo[]): Partial<Actividad> {
  if (!preguntas.length) {
    // Solo material: nada que entregar ni calificar.
    return { reactivos: [], sinSolucion: true, sinPuntaje: true, rubricaConfirmada: true, criterios: undefined, formato: undefined, intentos: 1 };
  }
  // Cuestionario: 1 intento, en la app, se califica al instante con la clave (sin rúbrica que revisar).
  return { reactivos: preguntas, sinSolucion: false, sinPuntaje: false, rubricaConfirmada: true, criterios: undefined, formato: "plataforma", intentos: 1 };
}

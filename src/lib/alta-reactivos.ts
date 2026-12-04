// Opciones del alta de actividad del profesor que no dependen de Next ni de la IA:
// - Quiz y Examen: los tipos de reactivo que elige el profesor (los mismos del autoestudio del
//   alumno, más "Carga de archivo") y la pista que se agrega a lo que pide a la IA.
// - Instrucciones para la actividad: texto del profesor que se imprime después del nombre y la
//   matrícula del alumno.
// - Tarea, Actividad y Ensayo: qué permite la entrega del alumno (cargar archivo, tomar foto).
import type { Actividad, FormatoActividad, Reactivo, TipoEjercicio } from "./tipos";

/** Tipos de reactivo que se eligen en Quiz y Examen, en el orden de los chips. */
export type TipoQuiz = Exclude<TipoEjercicio, "manuscrito"> | "carga_archivo";

export const TIPOS_QUIZ: TipoQuiz[] = [
  "opcion",
  "multirespuesta",
  "verdadero_falso",
  "completar",
  "relacion",
  "relacion_imagenes",
  "numerica",
  "numerica_desarrollo",
  "texto",
  "carga_archivo",
];

/** Largo máximo de las instrucciones para la actividad que escribe el profesor. */
export const LARGO_INSTRUCCIONES_ACTIVIDAD = 2000;

/** true si la etiqueta es un quiz o un examen (en cualquier idioma de la app). */
export function esEtiquetaQuiz(etiqueta: string | undefined): boolean {
  return /quiz|cuestionario|examen|exam|prova|pr[uü]fung|小テスト|試験|小测|测验|考试/i.test(etiqueta ?? "");
}

/** true si la etiqueta es una tarea, una actividad o un ensayo (en cualquier idioma de la app). */
export function esEtiquetaEntrega(etiqueta: string | undefined): boolean {
  const e = etiqueta ?? "";
  if (esEtiquetaQuiz(e)) return false;
  return /tarea|homework|devoir|tarefa|hausaufgabe|宿題|作业|actividad|activity|activit[eé]|atividade|aktivit[aä]t|[uü]bung|演習|练习|ensayo|essay|dissertation|ensaio|reda[cç][aã]o|aufsatz|作文|论文/i.test(
    e,
  );
}

/** Lee los tipos elegidos (JSON o lista separada por comas); sin tipos válidos, lista vacía (= mézclalos). */
export function leerTiposQuiz(v: unknown): TipoQuiz[] {
  if (typeof v !== "string" || !v.trim()) return [];
  let crudos: unknown;
  try {
    crudos = JSON.parse(v);
  } catch {
    crudos = v.split(",");
  }
  if (!Array.isArray(crudos)) return [];
  const validos = new Set<string>(TIPOS_QUIZ);
  return TIPOS_QUIZ.filter((t) => crudos.some((c: unknown) => typeof c === "string" && c.trim() === t && validos.has(t)));
}

/** Cómo se le describe a la IA cada tipo, según el formato de la actividad. */
const PISTAS: Record<TipoQuiz, { hoja: string; plataforma: string }> = {
  opcion: { hoja: "opción múltiple (opcion_multiple)", plataforma: "opción múltiple (opcion_multiple)" },
  multirespuesta: {
    hoja: "multirespuesta: opción múltiple en la que el alumno marca todas las correctas (opcion_multiple, con \"Marca todas las correctas\" en el enunciado)",
    plataforma: "multirespuesta (seleccion_multiple)",
  },
  verdadero_falso: { hoja: "verdadero o falso (verdadero_falso)", plataforma: "verdadero o falso (verdadero_falso)" },
  completar: {
    hoja: "completar palabras: enunciado con espacios para escribir la palabra que falta (abierto, lineas 3)",
    plataforma: "completar palabras: enunciado con espacios para escribir la palabra que falta (abierto, lineas 3)",
  },
  relacion: { hoja: "relación de columnas (relacion_columnas)", plataforma: "relación de columnas (relacion_columnas)" },
  relacion_imagenes: {
    hoja: "relación con imágenes: relación de columnas cuyos elementos se ilustran con un dibujo (relacion_columnas con ilustracion)",
    plataforma: "relación con imágenes (relacion_imagenes)",
  },
  numerica: {
    hoja: "numérica, solo el resultado: el alumno escribe solo el número con unidades (abierto, lineas 3)",
    plataforma: "numérica, solo el resultado (numerica)",
  },
  numerica_desarrollo: {
    hoja: "numérica con desarrollo: problema con procedimiento y resultado (desarrollo)",
    plataforma: "numérica con desarrollo: el alumno sube la foto de su procedimiento (desarrollo)",
  },
  texto: { hoja: "texto escrito: respuesta corta o ensayo (abierto)", plataforma: "texto escrito: respuesta corta o ensayo (abierto)" },
  carga_archivo: {
    hoja: "carga de archivo: el alumno anexa un archivo al entregar (carga_archivo)",
    plataforma: "carga de archivo: el alumno anexa un archivo en la app (carga_archivo)",
  },
};

/** Texto que se agrega a lo que pide el profesor para que la IA use solo los tipos elegidos. */
export function pistaTiposQuiz(tipos: TipoQuiz[], formato: FormatoActividad = "manuscrita"): string {
  if (!tipos.length) return "";
  const clave = formato === "plataforma" ? "plataforma" : "hoja";
  return `Tipos de reactivo que eligió el profesor (usa solo estos y repártelos si no indica cuántos de cada uno): ${tipos.map((t) => PISTAS[t][clave]).join("; ")}.`;
}

/** Instrucciones para la actividad: texto limpio y acotado; vacío, undefined. */
export function leerInstruccionesActividad(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const limpio = v
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, LARGO_INSTRUCCIONES_ACTIVIDAD);
  return limpio || undefined;
}

/**
 * Renglones de las instrucciones para la actividad tal como los escribió el profesor: cada salto de
 * línea es un renglón; "" marca un renglón en blanco (sin repetir ni dejarlos al inicio o al final).
 */
export function renglonesInstrucciones(texto: string | undefined): string[] {
  const salida: string[] = [];
  for (const crudo of (texto ?? "").split("\n")) {
    const l = crudo.trim();
    if (l) salida.push(l);
    else if (salida.length && salida[salida.length - 1] !== "") salida.push("");
  }
  while (salida[salida.length - 1] === "") salida.pop();
  return salida;
}

/** Párrafos de las instrucciones para la actividad (para imprimirlos). */
export function parrafosInstrucciones(texto: string | undefined): string[] {
  return (texto ?? "")
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

export interface EntregaPermite {
  /** El alumno puede cargar un archivo (PDF). */
  archivo: boolean;
  /** El alumno puede tomar una fotografía de su hoja. */
  foto: boolean;
}

/**
 * Lo que permite la entrega según los interruptores del alta: solo cuenta en Tarea, Actividad y
 * Ensayo. Con los dos encendidos (lo predeterminado) no se guarda nada; con los dos apagados, se
 * permiten ambos (la entrega no puede quedar sin forma de enviarse).
 */
export function leerEntregaPermite(etiqueta: string | undefined, archivo: unknown, foto: unknown): EntregaPermite | undefined {
  if (!esEtiquetaEntrega(etiqueta)) return undefined;
  const a = archivo !== "0";
  const f = foto !== "0";
  if ((a && f) || (!a && !f)) return undefined;
  return { archivo: a, foto: f };
}

/** Lo que permite la entrega de una actividad (sin valor, todo). */
export function permiteEntrega(act: Pick<Actividad, "entregaPermite">): EntregaPermite {
  return { archivo: act.entregaPermite?.archivo ?? true, foto: act.entregaPermite?.foto ?? true };
}

/** Reactivos que se responden anexando un archivo. */
export function reactivosConArchivo(act: Pick<Actividad, "reactivos">): Reactivo[] {
  return act.reactivos.filter((r) => r.tipo === "carga_archivo");
}

/** true si los archivos de los reactivos de carga de archivo los califica el profesor (no la IA). */
export function archivosLosCalificaProfesor(act: Pick<Actividad, "archivosCalifica">): boolean {
  return act.archivosCalifica === "profesor";
}

export function leerArchivosCalifica(v: unknown): "profesor" | undefined {
  return v === "profesor" ? "profesor" : undefined;
}

// Opciones del alta de actividad del profesor que no dependen de Next ni de la IA:
// - Quiz y Examen: los tipos de reactivo que elige el profesor (los mismos del autoestudio del
//   alumno, más "Carga de archivo") y la pista que se agrega a lo que pide a la IA.
// - Instrucciones para la actividad: texto del profesor que se imprime después del nombre y la
//   matrícula del alumno.
// - Tarea, Actividad y Ensayo: qué permite la entrega del alumno (cargar archivo, tomar foto).
import type { Actividad, FormatoActividad, Reactivo, TipoEjercicio } from "./tipos";

/** Tipos de reactivo que se eligen en Quiz y Examen, en el orden de los chips. */
export type TipoQuiz = Exclude<TipoEjercicio, "manuscrito"> | "carga_archivo" | "grabacion_voz";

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
  "grabacion_voz",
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
  grabacion_voz: {
    hoja: "grabación de voz: el alumno responde grabando su voz al entregar, por ejemplo para leer en voz alta, pronunciar o explicar oralmente (grabacion_voz)",
    plataforma: "grabación de voz: el alumno responde grabando su voz en la app, por ejemplo para leer en voz alta, pronunciar o explicar oralmente (grabacion_voz)",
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
  // Incluye los de grabación de voz: el audio se guarda como el archivo del reactivo.
  return act.reactivos.filter((r) => r.tipo === "carga_archivo");
}

/** true si los archivos de los reactivos de carga de archivo los califica el profesor (no la IA). */
export function archivosLosCalificaProfesor(act: Pick<Actividad, "archivosCalifica">): boolean {
  return act.archivosCalifica === "profesor";
}

export function leerArchivosCalifica(v: unknown): "profesor" | undefined {
  return v === "profesor" ? "profesor" : undefined;
}

// ---------- Palabras clave en negritas (instrucciones para la actividad) ----------

/** Palabras que nunca se resaltan (artículos, preposiciones y otras muy comunes). */
const VACIAS = new Set(
  "a al ante bajo cada como con contra cual de del desde donde durante e el ella ellas ellos en entre era es esa ese esta este esto estos estas fue ha hay la las le les lo los mas mi mis muy ni no nos o os otra otro para pero por que se si sin sobre su sus tal tambien te tiene todo toda todos todas tu tus un una uno unos unas y ya yo".split(" "),
);

/** Palabras que suelen ser clave en unas instrucciones aunque no estén en el título ni en la rúbrica. */
const CLAVES_COMUNES = ["pdf", "word", "excel", "powerpoint", "portada", "indice", "referencias", "fuentes", "creditos", "individual", "equipo", "pluma", "lapiz", "minutos", "procedimiento", "resultado", "unidades", "ortografia", "evidencia"];

const sinAcentos = (x: string) => x.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Palabras clave de una actividad: las de su título, sus criterios y los temas de sus reactivos. */
export function palabrasClave(act: Pick<Actividad, "titulo" | "criterios" | "reactivos">): string[] {
  const fuentes = [act.titulo, ...(act.criterios ?? []).map((c) => c.nombre), ...act.reactivos.map((r) => r.tema)];
  const claves = new Set<string>(CLAVES_COMUNES);
  for (const f of fuentes) {
    for (const p of (f ?? "").split(/[^\p{L}\p{N}]+/u)) {
      const n = sinAcentos(p);
      // Palabras de 5 letras o más, o claves cortas con número o mayúsculas (2D, 3D, PDF, MRU).
      if ((n.length >= 5 && !VACIAS.has(n)) || (/\d/.test(p) && /\p{L}/u.test(p)) || (p.length >= 2 && p === p.toUpperCase() && /\p{L}/u.test(p))) claves.add(n);
    }
  }
  return [...claves];
}

/** true si dos palabras (sin acentos) son la misma o variantes (simbología/simbologías, fotografía/fotográficos). */
function mismaRaiz(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i >= Math.max(5, Math.min(a.length, b.length) - 2);
}

/** Primera palabra de un renglón que parece verbo de instrucción (Investigarás, Escribe, Ubica…). */
function esVerboInicial(p: string): boolean {
  const n = sinAcentos(p);
  return n.length >= 4 && !VACIAS.has(n) && /^\p{L}+$/u.test(p) && /(as|es|is|ar|er|ir|a|e)$/.test(n);
}

/**
 * Resalta en negritas (**palabra**) las palabras clave de las instrucciones del profesor: el verbo
 * con que empieza cada renglón y las palabras del título, la rúbrica y los temas de la actividad.
 * Si el profesor ya marcó negritas con **, se respeta lo que escribió. Las fórmulas ($…$) no se tocan.
 */
export function resaltarClaves(texto: string, claves: string[]): string {
  if (!texto || texto.includes("**")) return texto;
  return texto
    .split("\n")
    .map((renglon) =>
      renglon
        .split(/(\$[^$]*\$)/)
        .map((tramo, k) => {
          if (tramo.startsWith("$")) return tramo;
          let primera = k === 0;
          return tramo.replace(/[\p{L}\p{N}]+/gu, (p, pos: number) => {
            const inicial = primera && renglon.slice(0, pos).trim() === "";
            primera = false;
            const n = sinAcentos(p);
            const clave = !VACIAS.has(n) && claves.some((c) => (c.length < 5 ? n === c : mismaRaiz(n, c)));
            return (inicial && esVerboInicial(p)) || clave ? `**${p}**` : p;
          });
        })
        .join("")
        // Dos palabras clave seguidas quedan en una sola negrita (sin cruzar renglones).
        .replace(/\*\*([ \t]+)\*\*/g, "$1"),
    )
    .join("\n");
}

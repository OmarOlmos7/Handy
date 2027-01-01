// Ícono pequeño de cada tipo de actividad (etiqueta) en los chips del alta y de la edición.
// Se elige por palabras clave, en los idiomas de la app, para que también sirva con los tipos
// que escribe el profesor ("Examen Módulo", "Video Actividad"…).

/** Clase de tipo de actividad (para su ícono y su color). "otro" si no se reconoce. */
export type ClaseTipo =
  | "contenido"
  | "modulo"
  | "examen"
  | "quiz"
  | "reto"
  | "video"
  | "tarea"
  | "ensayo"
  | "proyecto"
  | "practica"
  | "ejercicio"
  | "lectura"
  | "exposicion"
  | "participacion"
  | "actividad"
  | "otro";

const REGLAS: [RegExp, string, ClaseTipo][] = [
  [/contenid|content|conte[uú]do|inhalt|コンテンツ|内容/i, "📎", "contenido"],
  [/m[oó]dulo|module|modul|モジュール|模块/i, "🗂️", "modulo"],
  [/examen|exam|prova|pr[uü]fung|試験|考试/i, "📝", "examen"],
  [/quiz|cuestionario|questionnaire|question[aá]rio|クイズ|小测|测验/i, "❓", "quiz"],
  [/reto|desaf|challenge|d[eé]fi|herausforderung|チャレンジ|挑战/i, "🏆", "reto"],
  [/video|vid[eé]o|ビデオ|動画|视频/i, "🎬", "video"],
  [/tarea|homework|devoir|tarefa|hausaufgabe|宿題|作业/i, "🏠", "tarea"],
  [/ensayo|essay|dissertation|ensaio|aufsatz|作文|论文|小論文/i, "🖋️", "ensayo"],
  [/proyecto|project|projet|projeto|projekt|プロジェクト|项目/i, "🛠️", "proyecto"],
  [/pr[aá]ctica|laboratorio|lab|practice|pratique|pr[aá]tica|praktikum|実験|实验/i, "🔬", "practica"],
  [/ejercicio|exercise|exercice|exerc[ií]cio|[üu]bung|練習|练习/i, "🧮", "ejercicio"],
  [/lectura|reading|lecture|leitura|lesen|読|阅读/i, "📖", "lectura"],
  [/exposici[oó]n|presentaci[oó]n|presentation|apresenta|vortrag|発表|演讲/i, "🎤", "exposicion"],
  [/participaci[oó]n|participation|participa|beteiligung|参加|参与/i, "🙋", "participacion"],
  [/secuencia|sequence|s[eé]quence|sequ[eê]ncia|sequenz|シーケンス|序列/i, "🧭", "actividad"],
  [/actividad|activity|activit[eé]|atividade|aktivit[aä]t|アクティビティ|活动/i, "✏️", "actividad"],
];

/** Clase del tipo de actividad (por palabras clave de su etiqueta). */
export function claseTipo(etiqueta: string | undefined): ClaseTipo {
  return (etiqueta && REGLAS.find(([r]) => r.test(etiqueta))?.[2]) || "otro";
}

/** Color de cada clase de tipo por omisión (pedido de Omar: contenido verde, práctica azul, quiz naranja, ejercicios amarillo). */
export const COLOR_TIPO_PREDETERMINADO: Record<ClaseTipo, string> = {
  contenido: "verde",
  practica: "azul",
  quiz: "naranja",
  ejercicio: "amarillo",
  examen: "rojo",
  tarea: "morado",
  actividad: "rosa",
  lectura: "cian",
  proyecto: "indigo",
  video: "lima",
  ensayo: "turquesa",
  exposicion: "cafe",
  reto: "fucsia",
  participacion: "gris",
  modulo: "gris",
  otro: "gris",
};

/** Clases que se muestran en Configuración, en este orden. */
export const CLASES_TIPO: ClaseTipo[] = ["contenido", "practica", "quiz", "ejercicio", "examen", "tarea", "actividad", "lectura", "proyecto", "video", "ensayo", "exposicion", "reto", "participacion", "modulo", "otro"];

/** Color (clave de la paleta) del tipo de una actividad: el que eligió el profesor o el predeterminado. */
export function colorTipo(etiqueta: string | undefined, propios?: Partial<Record<string, string>>): string {
  const c = claseTipo(etiqueta);
  return propios?.[c] ?? COLOR_TIPO_PREDETERMINADO[c];
}

/** Ícono del tipo de actividad; 🏷️ si no se reconoce. */
export function iconoTipoActividad(etiqueta: string): string {
  return REGLAS.find(([r]) => r.test(etiqueta))?.[1] ?? "🏷️";
}

/** true si la etiqueta es la de las actividades de contenido (en cualquier idioma de la app). */
export function esEtiquetaContenido(etiqueta: string): boolean {
  return /^\s*(contenido|content|contenu|conte[uú]do|inhalt|コンテンツ|内容)\s*$/i.test(etiqueta);
}

/** true si la etiqueta es la de la secuencia didáctica (en cualquier idioma de la app). */
export function esEtiquetaSecuencia(etiqueta: string): boolean {
  return /^\s*(secuencia did[aá]ctica|learning sequence|s[eé]quence didactique|sequ[eê]ncia did[aá]tica|lernsequenz|学習シーケンス|教学序列)\s*$/i.test(etiqueta);
}

/** true si la etiqueta es la de los proyectos con evaluación por etapas (en cualquier idioma de la app). */
export function esEtiquetaProyecto(etiqueta: string): boolean {
  return /^\s*(proyecto|project|projet|projeto|projekt|プロジェクト|项目)\s*$/i.test(etiqueta);
}

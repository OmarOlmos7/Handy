// iEureka planner: plan de trabajo de cada equipo de un proyecto. Los integrantes dan de alta sus
// actividades (nombre corto, descripción, fechas de inicio y término, responsable, avance, archivos y
// ligas para editar en OneDrive o Google Drive) y las ven en un diagrama de Gantt. Cada actividad
// tiene un chat de comentarios para documentar mejoras. Este módulo no usa nada del servidor: hace
// las cuentas del diagrama y limpia lo que llega del formulario (lo comparten páginas, rutas y pruebas).
import { nuevoIdCorto } from "./proyectos";
import type { ComentarioPlanner, LigaPlanner, Proyecto, TareaPlanner } from "./tipos";

export const MAX_TAREAS_EQUIPO = 60;
export const MAX_LIGAS = 5;
export const MAX_ANEXOS_TAREA = 5;
export const MAX_COMENTARIO = 1500;
export const MAX_NOMBRE = 60;
export const MAX_DESCRIPCION = 1500;
/** Máximo de días de una actividad (para que una fecha mal escrita no estire el diagrama sin fin). */
export const MAX_DIAS_TAREA = 366;

export type EstadoTarea = "pendiente" | "en_curso" | "atrasada" | "terminada";

const DIA = 86_400_000;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Días entre dos fechas yyyy-mm-dd (b - a). */
export function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DIA);
}

/** Suma días a una fecha yyyy-mm-dd. */
export function sumarDias(fecha: string, dias: number): string {
  return new Date(Date.parse(`${fecha}T00:00:00Z`) + dias * DIA).toISOString().slice(0, 10);
}

export function esFecha(x: unknown): x is string {
  return typeof x === "string" && FECHA.test(x) && !Number.isNaN(Date.parse(`${x}T00:00:00Z`)) && sumarDias(x, 0) === x;
}

/** Estado de una actividad según su avance y la fecha de hoy. */
export function estadoTarea(t: Pick<TareaPlanner, "inicio" | "fin" | "avance">, hoy: string): EstadoTarea {
  if (t.avance >= 100) return "terminada";
  if (hoy > t.fin) return "atrasada";
  if (hoy >= t.inicio) return "en_curso";
  return "pendiente";
}

/** Servicio de una liga por su dominio: OneDrive (y SharePoint), Google Drive (y Docs) u otro sitio. */
export function servicioDeLiga(url: string): LigaPlanner["servicio"] {
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return "otra";
  }
  const es = (d: string) => host === d || host.endsWith(`.${d}`);
  if (es("onedrive.live.com") || es("1drv.ms") || es("sharepoint.com") || es("onedrive.com") || es("office.com") || es("live.com")) return "onedrive";
  if (es("drive.google.com") || es("docs.google.com")) return "drive";
  return "otra";
}

/** Limpia una liga: solo https (o http) con dominio; devuelve undefined si no sirve. */
export function limpiarLiga(x: unknown): LigaPlanner | undefined {
  const crudo = x && typeof x === "object" ? (x as Partial<LigaPlanner>) : { url: String(x ?? "") };
  const texto = String(crudo.url ?? "").trim().slice(0, 1000);
  let url: URL;
  try {
    url = new URL(texto);
  } catch {
    return undefined;
  }
  if ((url.protocol !== "https:" && url.protocol !== "http:") || !url.hostname.includes(".") || url.username || url.password) return undefined;
  const servicio = servicioDeLiga(url.href);
  const titulo = String(crudo.titulo ?? "").trim().slice(0, 80) || (servicio === "onedrive" ? "OneDrive" : servicio === "drive" ? "Google Drive" : url.hostname);
  return { url: url.href, titulo, servicio };
}

export function limpiarLigas(xs: unknown): LigaPlanner[] {
  if (!Array.isArray(xs)) return [];
  const ligas: LigaPlanner[] = [];
  for (const x of xs) {
    const l = limpiarLiga(x);
    if (l && !ligas.some((y) => y.url === l.url)) ligas.push(l);
  }
  return ligas.slice(0, MAX_LIGAS);
}

export type ErrorTarea = "nombre" | "fechas" | "orden" | "duracion" | "responsable";

export interface DatosTarea {
  nombre: string;
  descripcion: string;
  inicio: string;
  fin: string;
  responsable: string;
  avance: number;
  ligas: LigaPlanner[];
}

/**
 * Limpia y revisa los datos de una actividad que llegan del formulario. El responsable debe ser un
 * integrante del equipo (o quedar sin asignar).
 */
export function limpiarTarea(x: Record<string, unknown>, integrantes: readonly string[]): { datos: DatosTarea } | { error: ErrorTarea } {
  const nombre = String(x.nombre ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_NOMBRE);
  if (!nombre) return { error: "nombre" };
  const inicio = String(x.inicio ?? "");
  const fin = String(x.fin ?? "");
  if (!esFecha(inicio) || !esFecha(fin)) return { error: "fechas" };
  if (fin < inicio) return { error: "orden" };
  if (diasEntre(inicio, fin) > MAX_DIAS_TAREA) return { error: "duracion" };
  const responsable = String(x.responsable ?? "").trim();
  if (responsable && !integrantes.includes(responsable)) return { error: "responsable" };
  const avanceCrudo = Number(x.avance);
  const avance = Number.isFinite(avanceCrudo) ? Math.max(0, Math.min(100, Math.round(avanceCrudo))) : 0;
  return {
    datos: {
      nombre,
      descripcion: String(x.descripcion ?? "").trim().slice(0, MAX_DESCRIPCION),
      inicio,
      fin,
      responsable,
      avance,
      ligas: limpiarLigas(x.ligas),
    },
  };
}

/** Comentario nuevo del chat de una actividad (texto recortado); undefined si viene vacío. */
export function nuevoComentario(rol: ComentarioPlanner["rol"], autor: string, texto: unknown, fecha: string): ComentarioPlanner | undefined {
  const limpio = String(texto ?? "").trim().slice(0, MAX_COMENTARIO);
  return limpio ? { id: nuevoIdCorto("c"), rol, autor, texto: limpio, fecha } : undefined;
}

/** Actividades de un equipo, en orden de inicio (y de término y nombre si empatan). */
export function tareasDeEquipo(planner: readonly TareaPlanner[] | undefined, proyectoId: string, equipoId: string): TareaPlanner[] {
  return (planner ?? [])
    .filter((t) => t.proyectoId === proyectoId && t.equipoId === equipoId)
    .sort((a, b) => a.inicio.localeCompare(b.inicio) || a.fin.localeCompare(b.fin) || a.nombre.localeCompare(b.nombre));
}

/** Hito del diagrama: la fecha de entrega de una etapa del proyecto. */
export interface HitoGantt {
  fecha: string;
  nombre: string;
}

export function hitosDeProyecto(p: Pick<Proyecto, "etapas">): HitoGantt[] {
  return p.etapas.filter((e) => esFecha(e.fecha)).map((e) => ({ fecha: e.fecha!, nombre: e.nombre }));
}

export interface MarcaEscala {
  fecha: string;
  /** Posición desde la izquierda, en porcentaje del ancho del diagrama. */
  izquierda: number;
  /** true en el primer día de un mes (para escribir el nombre del mes). */
  mes: boolean;
}

export interface EscalaGantt {
  desde: string;
  /** Último día que cabe en el diagrama. */
  hasta: string;
  dias: number;
  /** Cada cuántos días va una marca (1, 7 o 14, según lo largo del plan). */
  paso: number;
  marcas: MarcaEscala[];
  /** Posición de hoy (porcentaje) o null si hoy queda fuera. */
  hoy: number | null;
}

/**
 * Escala del diagrama de Gantt: va del lunes anterior a la primera fecha (actividades, hitos y hoy)
 * hasta el domingo posterior a la última, con un mínimo de dos semanas. Las marcas van cada día en
 * planes cortos, cada semana en los medianos y cada dos semanas en los largos.
 */
export function escalaGantt(tareas: readonly Pick<TareaPlanner, "inicio" | "fin">[], hitos: readonly HitoGantt[], hoy: string): EscalaGantt {
  const fechas = [...tareas.flatMap((t) => [t.inicio, t.fin]), ...hitos.map((h) => h.fecha), hoy].filter(esFecha).sort();
  const primera = fechas[0] ?? hoy;
  const ultima = fechas.at(-1) ?? hoy;
  const lunes = (f: string) => sumarDias(f, -((new Date(`${f}T00:00:00Z`).getUTCDay() + 6) % 7));
  const desde = lunes(primera);
  let hasta = sumarDias(lunes(ultima), 6);
  if (diasEntre(desde, hasta) < 13) hasta = sumarDias(desde, 13);
  const dias = diasEntre(desde, hasta) + 1;
  const paso = dias <= 21 ? 1 : dias <= 120 ? 7 : 14;
  const marcas: MarcaEscala[] = [];
  for (let d = 0; d < dias; d += paso) {
    const fecha = sumarDias(desde, d);
    marcas.push({ fecha, izquierda: (d / dias) * 100, mes: d === 0 || fecha.slice(5, 7) !== sumarDias(fecha, -paso).slice(5, 7) });
  }
  const h = diasEntre(desde, hoy);
  return { desde, hasta, dias, paso, marcas, hoy: h >= 0 && h < dias ? ((h + 0.5) / dias) * 100 : null };
}

/** Posición de una barra (o de un hito si inicio = fin) en porcentaje del ancho del diagrama. */
export function barraGantt(e: Pick<EscalaGantt, "desde" | "dias">, inicio: string, fin: string): { izquierda: number; ancho: number } {
  const a = Math.max(0, diasEntre(e.desde, inicio));
  const b = Math.min(e.dias, diasEntre(e.desde, fin) + 1);
  return { izquierda: (a / e.dias) * 100, ancho: (Math.max(0, b - a) / e.dias) * 100 };
}

export interface ResumenPlanner {
  total: number;
  terminadas: number;
  atrasadas: number;
  enCurso: number;
  pendientes: number;
  /** Avance del equipo: promedio del avance de sus actividades ponderado por días (0 a 100). */
  avance: number;
  comentarios: number;
}

export function resumenPlanner(tareas: readonly TareaPlanner[], hoy: string): ResumenPlanner {
  const cuenta = { terminada: 0, atrasada: 0, en_curso: 0, pendiente: 0 } satisfies Record<EstadoTarea, number>;
  let peso = 0;
  let suma = 0;
  for (const t of tareas) {
    cuenta[estadoTarea(t, hoy)]++;
    const dias = diasEntre(t.inicio, t.fin) + 1;
    peso += dias;
    suma += dias * t.avance;
  }
  return {
    total: tareas.length,
    terminadas: cuenta.terminada,
    atrasadas: cuenta.atrasada,
    enCurso: cuenta.en_curso,
    pendientes: cuenta.pendiente,
    avance: peso ? Math.round(suma / peso) : 0,
    comentarios: tareas.reduce((s, t) => s + t.comentarios.length, 0),
  };
}

/** Carpeta de los archivos de una actividad del planner (dentro de la del proyecto). */
export function carpetaTarea(proyectoId: string, equipoId: string, tareaId: string): string {
  const seguro = (x: string) => x.replace(/[^A-Za-z0-9_-]/g, "_");
  return `proyectos/${seguro(proyectoId)}/planner/${seguro(equipoId)}/${seguro(tareaId)}`;
}

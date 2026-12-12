// Planeación didáctica con IA: el profesor sube el programa, el syllabus, el libro de texto y otros
// documentos; la IA los lee y propone la asignatura, la tabla de planeación por unidad y los recursos
// del libro (exámenes diagnóstico, lecturas, actividades…). Todo lo que se cuenta o se reparte en el
// tiempo (periodos, cantidades disponibles, qué recurso sigue) lo calcula este archivo, sin IA.
import { lineaTiempoCurso } from "./linea-tiempo";
import type { ClaseDocumentoPlaneacion, FilaPlaneacion, RecursoLibro, TipoRecursoLibro, UnidadPlaneacion } from "./tipos";

export const TIPOS_RECURSO: TipoRecursoLibro[] = ["diagnostico", "lectura", "actividad", "familia", "practica", "ejercicio"];
export const CLASES_DOCUMENTO: ClaseDocumentoPlaneacion[] = ["programa", "syllabus", "libro", "trabajo", "temario"];

export const MAX_DOCUMENTOS = 8;
/** Tamaño máximo de cada documento y de todos juntos (Caddy y el proxy aceptan 210 MB por petición). */
export const MAX_BYTES_DOCUMENTO = 100 * 1024 * 1024;
export const MAX_BYTES_PLANEACION = 200 * 1024 * 1024;
/** Páginas que se leen como máximo de un libro escaneado (sin texto) en una sola unidad. */
export const MAX_PAGINAS_ESCANEADAS = 40;
/** Actividades que se piden como máximo de un tipo en un tema cuando el libro no trae ese recurso. */
export const MAX_SIN_LIBRO = 3;
/** Caracteres de texto del libro que se mandan a la IA al leer una unidad. */
export const MAX_TEXTO_UNIDAD = 160_000;
/** Caracteres de los documentos de apoyo (programa, syllabus, temario…) para el primer análisis. */
export const MAX_TEXTO_APOYO = 90_000;

export function esTipoRecurso(v: unknown): v is TipoRecursoLibro {
  return typeof v === "string" && (TIPOS_RECURSO as string[]).includes(v);
}

export function esClaseDocumento(v: unknown): v is ClaseDocumentoPlaneacion {
  return typeof v === "string" && (CLASES_DOCUMENTO as string[]).includes(v);
}

const limpio = (v: unknown, max = 400) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

const normal = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * Índice del tema que nombra la IA: un número (desde 1) o el nombre del tema. Si no se reconoce,
 * el primero de la unidad (así el recurso no se pierde).
 */
export function indiceTema(valor: unknown, temas: string[]): number {
  if (temas.length === 0) return 0;
  const n = typeof valor === "number" ? valor : /^\s*\d+\s*$/.test(String(valor ?? "")) ? Number(valor) : NaN;
  if (Number.isInteger(n) && n >= 1 && n <= temas.length) return n - 1;
  const buscado = normal(String(valor ?? ""));
  if (buscado) {
    const exacto = temas.findIndex((t) => normal(t) === buscado);
    if (exacto >= 0) return exacto;
    const parcial = temas.findIndex((t) => normal(t).includes(buscado) || buscado.includes(normal(t)));
    if (parcial >= 0) return parcial;
  }
  return 0;
}

/** Páginas de un rango que propone la IA, dentro del libro y en orden; undefined si no sirve. */
export function rangoValido(desde: unknown, hasta: unknown, total: number): { desde: number; hasta: number } | undefined {
  let a = Math.round(Number(desde));
  let b = Math.round(Number(hasta));
  if (!Number.isFinite(a) || total < 1) return undefined;
  if (!Number.isFinite(b)) b = a;
  if (b < a) [a, b] = [b, a];
  a = Math.max(1, Math.min(total, a));
  b = Math.max(1, Math.min(total, b));
  return { desde: a, hasta: b };
}

/**
 * Páginas del libro de cada unidad. La IA da el inicio (y a veces el fin) de cada una; las que faltan
 * o se enciman se acomodan: cada unidad termina donde empieza la siguiente y la última, al final del
 * libro (o donde dijo la IA).
 */
export function paginasDeUnidades(propuestas: ({ desde?: number; hasta?: number } | undefined)[], total: number): ({ desde: number; hasta: number } | undefined)[] {
  if (total < 1) return propuestas.map(() => undefined);
  const inicios = propuestas.map((p) => (p?.desde && Number.isFinite(p.desde) ? Math.max(1, Math.min(total, Math.round(p.desde))) : undefined));
  return inicios.map((desde, i) => {
    if (desde === undefined) return undefined;
    const siguiente = inicios.slice(i + 1).find((x): x is number => x !== undefined && x > desde);
    const propio = propuestas[i]?.hasta;
    let hasta = siguiente !== undefined ? siguiente - 1 : propio && Number.isFinite(propio) ? Math.round(propio) : total;
    if (siguiente !== undefined && propio && Number.isFinite(propio) && propio >= desde && propio < siguiente) hasta = Math.round(propio);
    hasta = Math.max(desde, Math.min(total, hasta));
    return { desde, hasta };
  });
}

/** Deja lo que la IA propone para una unidad dentro de lo válido: temas existentes y páginas del rango. */
export function limpiarUnidadIA(
  salida: {
    filas: { tema: unknown; actividad: unknown; ensenanza: unknown; aprendizaje: unknown }[];
    recursos: { tipo: unknown; titulo: unknown; tema: unknown; desde: unknown; hasta: unknown; formato: unknown; descripcion: unknown }[];
  },
  temas: string[],
  rango: { desde: number; hasta: number } | undefined,
  nuevoId: (i: number) => string,
): { filas: FilaPlaneacion[]; recursos: RecursoLibro[] } {
  const porTema = new Map<number, FilaPlaneacion>();
  for (const f of salida.filas ?? []) {
    const tema = indiceTema(f.tema, temas);
    if (porTema.has(tema)) continue;
    porTema.set(tema, { tema, actividad: limpio(f.actividad, 300), ensenanza: limpio(f.ensenanza, 600), aprendizaje: limpio(f.aprendizaje, 600) });
  }
  // Un renglón por tema, aunque la IA se haya saltado alguno.
  const filas = temas.map((_, tema) => porTema.get(tema) ?? { tema, actividad: "", ensenanza: "", aprendizaje: "" });
  const recursos: RecursoLibro[] = [];
  const vistos = new Set<string>();
  for (const r of salida.recursos ?? []) {
    if (!esTipoRecurso(r.tipo) || !rango) continue;
    const paginas = rangoValido(r.desde, r.hasta, rango.hasta);
    if (!paginas || paginas.hasta < rango.desde) continue;
    const desde = Math.max(rango.desde, paginas.desde);
    // Un recurso de más de 6 páginas casi siempre es un error de lectura: se corta.
    const hasta = Math.min(paginas.hasta, desde + 5);
    const titulo = limpio(r.titulo, 160) || `${r.tipo} p. ${desde}`;
    const clave = `${r.tipo}|${normal(titulo)}|${desde}`;
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    recursos.push({
      id: nuevoId(recursos.length),
      tipo: r.tipo,
      titulo,
      tema: indiceTema(r.tema, temas),
      desde,
      hasta,
      formato: r.formato === "plataforma" || r.formato === "digital" ? "plataforma" : "manuscrita",
      descripcion: limpio(r.descripcion, 600),
    });
  }
  recursos.sort((a, b) => a.desde - b.desde || TIPOS_RECURSO.indexOf(a.tipo) - TIPOS_RECURSO.indexOf(b.tipo));
  return { filas, recursos };
}

export type ConteoTipos = Record<TipoRecursoLibro, number>;

export function conteoVacio(): ConteoTipos {
  return { diagnostico: 0, lectura: 0, actividad: 0, familia: 0, practica: 0, ejercicio: 0 };
}

/** Recursos del libro de cada tipo en la unidad (o solo en un tema). `libres`: sin usar todavía. */
export function contarRecursos(recursos: RecursoLibro[], opciones: { tema?: number; libres?: boolean } = {}): ConteoTipos {
  const c = conteoVacio();
  for (const r of recursos) {
    if (opciones.tema !== undefined && r.tema !== opciones.tema) continue;
    if (opciones.libres && r.actividadId) continue;
    c[r.tipo] += 1;
  }
  return c;
}

/** Cuántas actividades de un tipo se pueden pedir en un tema: las del libro sin usar, o unas cuantas con IA si el libro no trae. */
export function maximoPedido(unidad: Pick<UnidadPlaneacion, "recursos">, tema: number, tipo: TipoRecursoLibro, hayLibro: boolean): number {
  const libres = unidad.recursos.filter((r) => r.tema === tema && r.tipo === tipo && !r.actividadId).length;
  if (libres > 0) return libres;
  const usados = unidad.recursos.some((r) => r.tema === tema && r.tipo === tipo);
  // Con libro y ya usados todos sus recursos de ese tipo, no se inventan más; sin libro, con IA.
  return hayLibro && usados ? 0 : MAX_SIN_LIBRO;
}

/** Siguiente recurso del libro sin usar para un tema y tipo; undefined si no queda (se genera con IA). */
export function siguienteRecurso(unidad: Pick<UnidadPlaneacion, "recursos">, tema: number, tipo: TipoRecursoLibro): RecursoLibro | undefined {
  return unidad.recursos.find((r) => r.tema === tema && r.tipo === tipo && !r.actividadId);
}

/** Lee lo que pide el profesor: cantidad entera entre 0 y el máximo. */
export function leerCantidad(v: unknown, max: number): number {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, Math.max(0, max)) : 0;
}

export interface Periodo {
  desde: string;
  hasta: string;
}

/**
 * Periodo de cada unidad: el curso repartido en partes iguales (igual que la línea de tiempo del
 * curso) y, dentro de cada unidad, el periodo de cada tema también en partes iguales.
 */
export function periodosPlaneacion(unidades: { temas: unknown[] }[], inicio: string | undefined, fin: string | undefined): { unidad?: Periodo; temas: (Periodo | undefined)[] }[] {
  const linea = inicio ? lineaTiempoCurso(unidades.map((_, i) => String(i)), inicio, fin, inicio) : null;
  return unidades.map((u, i) => {
    const tramo = linea?.[i];
    if (!tramo) return { temas: u.temas.map(() => undefined) };
    const temas = lineaTiempoCurso(
      u.temas.map((_, j) => String(j)),
      tramo.desde,
      tramo.hasta,
      tramo.desde,
    );
    return { unidad: { desde: tramo.desde, hasta: tramo.hasta }, temas: u.temas.map((_, j) => (temas?.[j] ? { desde: temas[j].desde, hasta: temas[j].hasta } : undefined)) };
  });
}

/** Semanas (redondeadas hacia arriba) entre dos fechas AAAA-MM-DD, ambas incluidas. */
export function semanasDe(p: Periodo): number {
  const a = Date.parse(`${p.desde}T00:00:00Z`);
  const b = Date.parse(`${p.hasta}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return 0;
  return Math.max(1, Math.ceil((Math.round((b - a) / 86_400_000) + 1) / 7));
}

/** Texto de unas páginas del libro para la IA, con su número de página del PDF. */
export function textoDePaginas(textos: string[], desde: number, hasta: number, max = MAX_TEXTO_UNIDAD): string {
  const partes: string[] = [];
  let largo = 0;
  for (let p = desde; p <= hasta && p <= textos.length; p++) {
    const bloque = `=== Página ${p} del PDF ===\n${(textos[p - 1] ?? "").trim()}`;
    if (largo + bloque.length > max) {
      partes.push(`=== (se cortó aquí: faltan las páginas ${p} a ${hasta}) ===`);
      break;
    }
    partes.push(bloque);
    largo += bloque.length + 2;
  }
  return partes.join("\n\n");
}

/**
 * Índice del libro para ubicar las unidades: el principio de cada página (sus primeras palabras).
 * Así la IA sabe en qué página del PDF empieza cada unidad aunque la numeración impresa sea otra.
 */
export function indiceDeLibro(textos: string[], porPagina = 90, max = 40_000): string {
  const lineas: string[] = [];
  let largo = 0;
  for (const [i, t] of textos.entries()) {
    const inicio = t.replace(/\s+/g, " ").trim().slice(0, porPagina);
    if (!inicio) continue;
    const linea = `p${i + 1}: ${inicio}`;
    if (largo + linea.length > max) break;
    lineas.push(linea);
    largo += linea.length + 1;
  }
  return lineas.join("\n");
}

/** El PDF casi no trae texto (escaneado): menos de 40 caracteres por página en promedio. */
export function pareceEscaneado(textos: string[]): boolean {
  if (textos.length === 0) return true;
  const total = textos.reduce((s, t) => s + t.replace(/\s+/g, "").length, 0);
  return total / textos.length < 40;
}

/** Recorta texto largo de los documentos de apoyo para que quepan todos en el primer análisis. */
export function repartirTexto(documentos: { nombre: string; texto: string }[], max = MAX_TEXTO_APOYO): string {
  if (documentos.length === 0) return "";
  const cupo = Math.floor(max / documentos.length);
  return documentos.map((d) => `### ${d.nombre}\n${d.texto.length > cupo ? `${d.texto.slice(0, cupo)}\n(…se cortó el resto del documento)` : d.texto}`).join("\n\n");
}

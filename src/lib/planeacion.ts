// Planeación didáctica con IA: el profesor sube el programa, el syllabus, el libro de texto y otros
// documentos; la IA los lee y propone la asignatura, la tabla de planeación por unidad y los recursos
// del libro (exámenes diagnóstico, lecturas, actividades…). Todo lo que se cuenta o se reparte en el
// tiempo (periodos, cantidades disponibles, qué recurso sigue) lo calcula este archivo, sin IA.
import { lineaTiempoCurso } from "./linea-tiempo";
import type { Actividad, BaseDeDatos, ClaseDocumentoPlaneacion, Planeacion, FilaPlaneacion, RecursoLibro, TipoRecursoLibro, UnidadPlaneacion } from "./tipos";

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

/**
 * Índice del subtema (desde 0) que nombra la IA dentro de su tema: un número (desde 1) o el nombre.
 * 0, vacío o lo que no se reconoce = -1 (trabaja todo el tema).
 */
export function indiceSubtema(valor: unknown, subtemas: string[]): number {
  if (subtemas.length === 0) return -1;
  const n = typeof valor === "number" ? valor : /^\s*\d+\s*$/.test(String(valor ?? "")) ? Number(valor) : NaN;
  if (Number.isInteger(n)) return n >= 1 && n <= subtemas.length ? n - 1 : -1;
  const buscado = normal(String(valor ?? ""));
  if (!buscado) return -1;
  const exacto = subtemas.findIndex((t) => normal(t) === buscado);
  if (exacto >= 0) return exacto;
  return subtemas.findIndex((t) => normal(t).includes(buscado) || buscado.includes(normal(t)));
}

// Palabras que no distinguen un subtema de otro.
const VACIAS = new Set(
  "para como cual cuales con del las los que por una uno unos unas sus entre sobre desde hasta este esta estos estas otra otras otro otros forma valor calculo calcular representar representacion resolver solucion problemas problema actividad actividades lectura practica ejercicios ejercicio".split(" "),
);
// Sin plural ("volúmenes" y "volumen" cuentan igual).
const palabrasClave = (s: string) =>
  new Set(
    normal(s)
      .split(" ")
      .filter((w) => w.length >= 4 && !VACIAS.has(w))
      .map((w) => w.replace(/(es|s)$/, "")),
  );

/**
 * Subtema al que se parece más un texto (título y descripción de una actividad), por palabras en
 * común con el nombre del subtema. -1 si ninguno se parece lo suficiente o hay empate.
 */
export function subtemaPorTexto(texto: string, subtemas: string[]): number {
  const enTexto = palabrasClave(texto);
  if (enTexto.size === 0) return -1;
  let mejor = -1;
  let puntos = 0;
  let empate = false;
  subtemas.forEach((s, i) => {
    const propias = [...palabrasClave(s)];
    if (propias.length === 0) return;
    const comunes = propias.filter((w) => enTexto.has(w)).length;
    // Al menos dos palabras en común (o la única que tiene) y la mitad de las del subtema.
    if (comunes < Math.min(2, propias.length) || comunes / propias.length < 0.5) return;
    const p = comunes / propias.length + comunes / 100;
    if (p > puntos) {
      mejor = i;
      puntos = p;
      empate = false;
    } else if (p === puntos) empate = true;
  });
  return empate ? -1 : mejor;
}

/** Elemento que se acomoda por tema y subtema en la tabla de planeación. */
export interface ElementoTema<T> {
  /** Índice del tema; -1 = de toda la unidad. */
  tema: number;
  /** Índice del subtema si ya se sabe (la IA lo dio al leer el libro); -1 = todo el tema. */
  subtema?: number;
  /** Título y descripción, para ubicar el subtema cuando no se sabe. */
  texto: string;
  valor: T;
}

export interface GrupoTema<T> {
  /** Del tema en general (sin subtema reconocible). */
  general: T[];
  /** Una lista por subtema, en el orden del temario. */
  subtemas: T[][];
}

/**
 * Acomoda las actividades de una unidad en su tema y subtema (pedido de Omar, 2026-12-12): lo que
 * es de toda la unidad va aparte; dentro del tema, al subtema que dio la IA o al que se parece.
 */
export function agruparPorTema<T>(temas: { subtemas: string[] }[], elementos: ElementoTema<T>[]): { unidad: T[]; temas: GrupoTema<T>[] } {
  const grupos: GrupoTema<T>[] = temas.map((t) => ({ general: [], subtemas: t.subtemas.map(() => []) }));
  const unidad: T[] = [];
  for (const e of elementos) {
    const g = grupos[e.tema];
    if (!g) {
      unidad.push(e.valor);
      continue;
    }
    const subtemas = temas[e.tema].subtemas;
    const s = e.subtema !== undefined && e.subtema >= 0 && e.subtema < subtemas.length ? e.subtema : subtemaPorTexto(e.texto, subtemas);
    if (s >= 0) g.subtemas[s].push(e.valor);
    else g.general.push(e.valor);
  }
  return { unidad, temas: grupos };
}

/**
 * Tema y subtema de la unidad que nombra el temario de una actividad (los textos de temas y subtemas
 * que se eligieron al darla de alta). -1 si no se reconoce.
 */
export function ubicarEnTemario(temas: { nombre: string; subtemas: string[] }[], elegidos: string[]): { tema: number; subtema: number } {
  const nombres = new Set(elegidos.map(normal).filter(Boolean));
  let tema = temas.findIndex((t) => nombres.has(normal(t.nombre)));
  // El subtema, dentro del tema que se reconoció o en cualquiera de la unidad.
  for (const [it, t] of temas.entries()) {
    if (tema >= 0 && it !== tema) continue;
    const k = t.subtemas.findIndex((x) => nombres.has(normal(x)));
    if (k >= 0) return { tema: it, subtema: k };
  }
  if (tema < 0) tema = -1;
  return { tema, subtema: -1 };
}

export interface SubtemaCurso<A> {
  indice: number;
  /** Mismo número que en la planeación ("1.3"). */
  numero: string;
  nombre: string;
  items: A[];
}

export interface TemaCurso<A> {
  indice: number;
  nombre: string;
  /** Número del tema si no tiene subtemas (es un solo punto de la línea de tiempo). */
  numero?: string;
  /** Del tema en general (sin subtema reconocible), o todas si el tema no tiene subtemas. */
  general: A[];
  subtemas: SubtemaCurso<A>[];
}

/** En orden de fecha (y de título si es la misma). */
export function porFecha<A extends { fechaAplicacion: string; titulo: string }>(lista: A[]): A[] {
  return [...lista].sort((x, y) => x.fechaAplicacion.localeCompare(y.fechaAplicacion) || x.titulo.localeCompare(y.titulo));
}

/**
 * Actividades de una unidad en la vista del curso (pedido de Omar, 2026-12-12): primero los temas;
 * dentro, cada subtema con sus actividades en orden de fecha. Las que no nombran un tema van aparte.
 */
export function agruparTemaSubtema<A extends { fechaAplicacion: string; titulo: string; temario?: { temas: string[] } }>(
  indiceUnidad: number,
  temas: { nombre: string; subtemas: string[] }[],
  actividades: A[],
): { temas: TemaCurso<A>[]; otras: A[] } {
  let k = 0;
  const grupos: TemaCurso<A>[] = temas.map((t, it) => {
    if (t.subtemas.length === 0) return { indice: it, nombre: t.nombre, numero: `${indiceUnidad + 1}.${++k}`, general: [], subtemas: [] };
    return { indice: it, nombre: t.nombre, general: [], subtemas: t.subtemas.map((nombre, j) => ({ indice: j, numero: `${indiceUnidad + 1}.${++k}`, nombre, items: [] })) };
  });
  const otras: A[] = [];
  for (const a of actividades) {
    const { tema, subtema } = ubicarEnTemario(temas, a.temario?.temas ?? []);
    const g = grupos[tema];
    if (!g) otras.push(a);
    else if (subtema >= 0 && g.subtemas[subtema]) g.subtemas[subtema].items.push(a);
    else g.general.push(a);
  }
  for (const g of grupos) {
    g.general = porFecha(g.general);
    for (const s of g.subtemas) s.items = porFecha(s.items);
  }
  return { temas: grupos, otras: porFecha(otras) };
}

/** Actividad dada de alta desde la planeación, con su recurso del libro si salió de uno. */
export interface GeneradaPlaneacion {
  actividad: Actividad;
  recurso?: RecursoLibro;
}

/**
 * Las actividades que se dieron de alta desde una unidad (solo las que siguen existiendo),
 * acomodadas en su tema (el del recurso del libro o el del temario de la actividad) y su subtema.
 */
export function generadasPorTema(
  temas: { nombre: string; subtemas: string[] }[],
  unidad: Pick<UnidadPlaneacion, "generadas" | "recursos">,
  actividades: Map<string, Actividad>,
): { unidad: GeneradaPlaneacion[]; temas: GrupoTema<GeneradaPlaneacion>[] } {
  return agruparPorTema(
    temas,
    unidad.generadas
      .map((id) => actividades.get(id))
      .filter((a) => a !== undefined)
      .map((a) => {
        const r = unidad.recursos.find((x) => x.actividadId === a.id);
        const enTemario = ubicarEnTemario(temas, a.temario?.temas ?? []);
        const tema = r ? r.tema : enTemario.tema;
        const subtema = r?.subtema !== undefined && r.subtema >= 0 ? r.subtema : enTemario.tema === tema && enTemario.subtema >= 0 ? enTemario.subtema : undefined;
        return { tema, subtema, texto: [a.titulo, r?.descripcion ?? ""].join(" "), valor: { actividad: a, recurso: r } };
      }),
  );
}

/**
 * Actividades asignadas en el curso con la herramienta Crear actividad (no salieron de la
 * planeación), por unidad y acomodadas en su tema y subtema (pedido de Omar, 2026-12-15). La unidad
 * es la que nombra su temario; si no nombra ninguna de la asignatura (actividades sin temario o de
 * otro temario), la del periodo que contiene su fecha. El tema y el subtema, los de su temario o, si
 * no se reconocen, el punto de la línea de tiempo de esa fecha. Las que no caen en ningún tema
 * quedan en `unidad`.
 */
export function asignadasDelCurso<A extends { id: string; titulo: string; grupoId: string; fechaAplicacion: string; temario?: { unidad: string; temas: string[] } }>(
  unidades: { nombre: string; temas: { nombre: string; subtemas: string[] }[] }[],
  calendario: (Pick<CalendarioUnidad, "unidad" | "puntos"> | undefined)[],
  grupoId: string,
  actividades: A[],
  deLaPlaneacion: Set<string>,
): { unidad: A[]; temas: GrupoTema<A>[] }[] {
  const nombres = unidades.map((u) => normal(u.nombre));
  const dentro = (p: Periodo | undefined, f: string) => !!p && f >= p.desde && f <= p.hasta;
  const porUnidad: ElementoTema<A>[][] = unidades.map(() => []);
  for (const a of actividades) {
    if (a.grupoId !== grupoId || deLaPlaneacion.has(a.id)) continue;
    const nombre = normal(a.temario?.unidad ?? "");
    let iu = nombre ? nombres.indexOf(nombre) : -1;
    if (iu < 0 && nombre) iu = nombres.findIndex((n) => n && (n.includes(nombre) || nombre.includes(n)));
    if (iu < 0) iu = calendario.findIndex((c) => dentro(c?.unidad, a.fechaAplicacion));
    if (iu < 0) continue;
    let { tema, subtema } = ubicarEnTemario(unidades[iu].temas, a.temario?.temas ?? []);
    if (tema < 0) {
      const punto = calendario[iu]?.puntos.find((p) => dentro(p, a.fechaAplicacion));
      if (punto) ({ tema, subtema } = punto);
    }
    porUnidad[iu].push({ tema, subtema: subtema >= 0 ? subtema : undefined, texto: a.titulo, valor: a });
  }
  return unidades.map((u, iu) => agruparPorTema(u.temas, porUnidad[iu]));
}

/**
 * Las actividades de cada punto de la línea de tiempo, por su clave ("tema.subtema"). Las del tema en
 * general van al primer punto del tema; las de toda la unidad no tienen punto.
 */
export function generadasPorPunto<T>(temas: { subtemas: string[] }[], grupos: GrupoTema<T>[]): Map<string, T[]> {
  const mapa = new Map<string, T[]>();
  const poner = (clave: string, lista: T[]) => mapa.set(clave, [...(mapa.get(clave) ?? []), ...lista]);
  grupos.forEach((g, it) => {
    const conSub = (temas[it]?.subtemas.length ?? 0) > 0;
    poner(clavePunto(it, conSub ? 0 : -1), g.general);
    g.subtemas.forEach((lista, k) => poner(clavePunto(it, k), lista));
  });
  return mapa;
}

/**
 * Pone las actividades dadas de alta desde la planeación al día: su temario nombra el tema y el
 * subtema donde quedaron, y las de los puntos pedidos toman la fecha de su subtema en la línea de
 * tiempo (las del tema en general, la del primer subtema). `claves`: por unidad, los puntos cuyas
 * fechas se aplican ("todas" = todos). Devuelve cuántas actividades cambiaron.
 */
export function sincronizarPlaneacion(
  db: Pick<BaseDeDatos, "actividades" | "asignaturas" | "grupos">,
  plan: Planeacion,
  claves: "todas" | Map<number, Set<string>>,
  /** Solo estas unidades (todas si no se dice). */
  unidades?: Set<number>,
): number {
  const asignatura = db.asignaturas?.find((a) => a.id === plan.asignaturaId);
  const grupo = db.grupos.find((g) => g.id === plan.grupoId);
  if (!asignatura || !grupo) return 0;
  const cal = calendarioPlaneacion(asignatura.unidades, grupo.inicio, grupo.fin, plan.unidades.map((u) => u.fechas));
  const actividades = new Map(db.actividades.filter((a) => a.grupoId === plan.grupoId).map((a) => [a.id, a]));
  let cambios = 0;
  plan.unidades.forEach((up, iu) => {
    const unidad = asignatura.unidades[iu];
    if (!unidad || (unidades && !unidades.has(iu))) return;
    const grupos = generadasPorTema(unidad.temas, up, actividades).temas;
    const fechaDe = (clave: string) => {
      if (claves !== "todas" && !claves.get(iu)?.has(clave)) return undefined;
      return cal[iu]?.puntos.find((p) => p.clave === clave)?.desde;
    };
    grupos.forEach((g, it) => {
      const tema = unidad.temas[it];
      const poner = (lista: GeneradaPlaneacion[], subtema: number) => {
        const fecha = fechaDe(clavePunto(it, tema.subtemas.length ? Math.max(0, subtema) : -1));
        for (const { actividad: a } of lista) {
          let cambio = false;
          if (fecha && a.fechaAplicacion !== fecha) {
            a.fechaAplicacion = fecha;
            cambio = true;
          }
          const temasTexto = [tema.nombre, ...(subtema >= 0 ? [tema.subtemas[subtema]] : [])];
          if (a.temario && a.temario.asignaturaId === asignatura.id && temasTexto.some((x) => !a.temario!.temas.includes(x))) {
            a.temario = { ...a.temario, unidad: unidad.nombre, temas: temasTexto };
            cambio = true;
          }
          if (cambio) cambios += 1;
        }
      };
      poner(g.general, -1);
      g.subtemas.forEach((lista, k) => poner(lista, k));
    });
  });
  return cambios;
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
    recursos: { tipo: unknown; titulo: unknown; tema: unknown; subtema?: unknown; desde: unknown; hasta: unknown; formato: unknown; descripcion: unknown; inicio?: unknown; fin?: unknown }[];
  },
  temas: string[],
  rango: { desde: number; hasta: number } | undefined,
  nuevoId: (i: number) => string,
  /** Subtemas de cada tema (para ubicar el subtema de cada recurso). */
  subtemas: string[][] = [],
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
    const tema = indiceTema(r.tema, temas);
    const subtema = indiceSubtema(r.subtema, subtemas[tema] ?? []);
    recursos.push({
      id: nuevoId(recursos.length),
      tipo: r.tipo,
      titulo,
      tema,
      ...(subtema >= 0 ? { subtema } : {}),
      desde,
      hasta,
      formato: r.formato === "plataforma" || r.formato === "digital" ? "plataforma" : "manuscrita",
      descripcion: limpio(r.descripcion, 600),
      ...(limpio(r.inicio, 200) ? { inicio: limpio(r.inicio, 200) } : {}),
      ...(limpio(r.fin, 200) ? { fin: limpio(r.fin, 200) } : {}),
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
export function contarRecursos(recursos: RecursoLibro[], opciones: { tema?: number; libres?: boolean; /** Solo los de este subtema (-1 = los del tema en general). */ subtema?: number } = {}): ConteoTipos {
  const c = conteoVacio();
  for (const r of recursos) {
    if (opciones.tema !== undefined && r.tema !== opciones.tema) continue;
    if (opciones.subtema !== undefined && (opciones.subtema < 0 ? r.subtema !== undefined && r.subtema >= 0 : r.subtema !== opciones.subtema)) continue;
    if (opciones.libres && r.actividadId) continue;
    c[r.tipo] += 1;
  }
  return c;
}

// Recursos que sirven a un subtema: los suyos y los del tema en general (sin subtema). Con -1 o sin
// subtema, todos los del tema.
const sirveA = (r: RecursoLibro, tema: number, subtema?: number) =>
  r.tema === tema && (subtema === undefined || subtema < 0 || r.subtema === undefined || r.subtema < 0 || r.subtema === subtema);

/**
 * Cuántas actividades de un tipo se pueden pedir en un tema (o en uno de sus subtemas): las del libro
 * sin usar, o unas cuantas con IA si el libro no trae.
 */
export function maximoPedido(unidad: Pick<UnidadPlaneacion, "recursos">, tema: number, tipo: TipoRecursoLibro, hayLibro: boolean, subtema?: number): number {
  const propios = unidad.recursos.filter((r) => r.tipo === tipo && sirveA(r, tema, subtema));
  const libres = propios.filter((r) => !r.actividadId).length;
  if (libres > 0) return libres;
  // Con libro y ya usados todos sus recursos de ese tipo, no se inventan más; sin libro, con IA.
  return hayLibro && propios.length > 0 ? 0 : MAX_SIN_LIBRO;
}

/**
 * Siguiente recurso del libro sin usar para un tema (o subtema: primero los suyos, luego los del tema
 * en general) y tipo; undefined si no queda (se genera con IA).
 */
export function siguienteRecurso(unidad: Pick<UnidadPlaneacion, "recursos">, tema: number, tipo: TipoRecursoLibro, subtema?: number): RecursoLibro | undefined {
  const libres = unidad.recursos.filter((r) => r.tipo === tipo && !r.actividadId && sirveA(r, tema, subtema));
  return libres.find((r) => subtema !== undefined && subtema >= 0 && r.subtema === subtema) ?? libres[0];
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

const DIA = 86_400_000;
const aDia = (f: string) => {
  const t = /^\d{4}-\d{2}-\d{2}$/.test(f) ? Date.parse(`${f}T00:00:00Z`) : NaN;
  return Number.isFinite(t) ? Math.round(t / DIA) : null;
};
const aFecha = (d: number) => new Date(d * DIA).toISOString().slice(0, 10);

/**
 * Punto de la línea de tiempo de la planeación: un subtema (o el tema, si no tiene subtemas), con
 * su número dentro de la unidad ("1.1", "1.2"…) y la fecha en que se trabaja.
 */
export interface PuntoPlaneacion {
  tema: number;
  /** Índice del subtema; -1 = el tema completo (no tiene subtemas). */
  subtema: number;
  /** "tema.subtema", con la que se guarda la fecha que movió el profesor. */
  clave: string;
  numero: string;
  nombre: string;
  desde: string;
  hasta: string;
  /** El profesor movió la fecha (no es la propuesta en partes iguales). */
  movido: boolean;
}

export interface CalendarioUnidad {
  unidad?: Periodo;
  /** Del primer al último día de sus subtemas. */
  temas: (Periodo | undefined)[];
  /** En el orden del temario; vacío si el curso no tiene fechas. */
  puntos: PuntoPlaneacion[];
}

export const clavePunto = (tema: number, subtema: number) => `${tema}.${subtema}`;

/** Punto del temario con su número de la tabla ("1.3"), aunque el curso no tenga fechas. */
export interface PuntoTemario {
  unidad: number;
  tema: number;
  /** -1 = el tema completo (no tiene subtemas). */
  subtema: number;
  numero: string;
  /** Tema y subtema, para que la IA lo reconozca por nombre. */
  nombre: string;
}

/** Los puntos de cada unidad numerados igual que en la tabla y la línea de tiempo. */
export function puntosTemario(unidades: { nombre: string; temas: { nombre: string; subtemas: string[] }[] }[]): PuntoTemario[] {
  return unidades.flatMap((u, iu) => {
    let k = 0;
    return u.temas.flatMap((t, it) =>
      (t.subtemas.length ? t.subtemas : [null]).map((sub, is) => ({
        unidad: iu,
        tema: it,
        subtema: sub === null ? -1 : is,
        numero: `${iu + 1}.${++k}`,
        nombre: `${u.nombre} › ${t.nombre}${sub === null ? "" : ` › ${sub}`}`,
      })),
    );
  });
}

/**
 * Fechas de la planeación (pedido de Omar, 2026-12-12): cada unidad y cada tema en partes iguales
 * como siempre y, dentro del tema, cada subtema en partes iguales; luego, las fechas que el profesor
 * movió en la línea de tiempo. Cada subtema dura hasta el día antes del siguiente; el último, hasta
 * el fin de la unidad. Las fechas fuera de la unidad o fuera de orden se ajustan.
 */
export function calendarioPlaneacion(
  unidades: { temas: { nombre: string; subtemas: string[] }[] }[],
  inicio: string | undefined,
  fin: string | undefined,
  fechas: (Record<string, string> | undefined)[] = [],
): CalendarioUnidad[] {
  const base = periodosPlaneacion(unidades, inicio, fin);
  return unidades.map((u, iu) => {
    const periodo = base[iu]?.unidad;
    if (!periodo) return { temas: u.temas.map(() => undefined), puntos: [] };
    const a = aDia(periodo.desde)!;
    const b = aDia(periodo.hasta)!;
    const movidas = fechas[iu] ?? {};
    const crudos: Omit<PuntoPlaneacion, "hasta" | "numero">[] = [];
    u.temas.forEach((tema, it) => {
      const pt = base[iu].temas[it] ?? periodo;
      const nombres = tema.subtemas.length ? tema.subtemas : [tema.nombre];
      const partes = lineaTiempoCurso(nombres.map(String), pt.desde, pt.hasta, pt.desde) ?? [];
      nombres.forEach((nombre, k) => {
        const subtema = tema.subtemas.length ? k : -1;
        const clave = clavePunto(it, subtema);
        const propia = movidas[clave] ? aDia(movidas[clave]) : null;
        const movido = propia !== null;
        crudos.push({ tema: it, subtema, clave, nombre, desde: aFecha(movido ? propia : aDia(partes[k]?.desde ?? pt.desde)!), movido });
      });
    });
    // En orden y dentro de la unidad.
    let previo = a;
    const dias = crudos.map((p) => {
      const d = Math.min(b, Math.max(previo, aDia(p.desde)!));
      previo = d;
      return d;
    });
    const puntos: PuntoPlaneacion[] = crudos.map((p, k) => ({
      ...p,
      numero: `${iu + 1}.${k + 1}`,
      desde: aFecha(dias[k]),
      hasta: aFecha(k + 1 < dias.length ? Math.max(dias[k], dias[k + 1] - 1) : b),
    }));
    const temas = u.temas.map((_, it) => {
      const propios = puntos.filter((p) => p.tema === it);
      return propios.length ? { desde: propios[0].desde, hasta: propios[propios.length - 1].hasta } : undefined;
    });
    return { unidad: periodo, temas, puntos };
  });
}

/**
 * Fecha a la que se puede mover un punto: dentro de su unidad y sin pasar al punto anterior ni al
 * siguiente (pueden compartir día). null si el punto no existe o la fecha no es válida.
 */
export function limitarFechaPunto(cal: CalendarioUnidad | undefined, clave: string, fecha: string): string | null {
  const k = cal?.puntos.findIndex((p) => p.clave === clave) ?? -1;
  const d = aDia(fecha);
  if (!cal?.unidad || k < 0 || d === null) return null;
  const min = k > 0 ? aDia(cal.puntos[k - 1].desde)! : aDia(cal.unidad.desde)!;
  const max = k + 1 < cal.puntos.length ? aDia(cal.puntos[k + 1].desde)! : aDia(cal.unidad.hasta)!;
  return aFecha(Math.min(max, Math.max(min, d)));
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

// ── Recorte del texto de una lectura del libro ─────────────────────────────────────────────────
// La IA solo da las primeras y últimas palabras de la lectura; el código ubica esas palabras en
// las páginas (con las posiciones del texto del PDF) y calcula el rectángulo de cada página.

/** Fragmento de texto del PDF con su posición (puntos PDF; y = línea base, crece hacia arriba). */
export interface TextoPosicionado {
  texto: string;
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

/** Página del PDF: su caja visible y sus fragmentos de texto en orden de lectura. */
export interface PaginaPosicionada {
  caja: { x0: number; y0: number; x1: number; y1: number };
  textos: TextoPosicionado[];
}

export interface CajaRecorte {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

/** Margen alrededor del texto recortado (puntos PDF). */
const MARGEN_RECORTE = 14;
/** Franja de arriba y de abajo de la página donde suelen ir encabezados y números de página. */
const FRANJA_CABECERA = 0.07;

/** Palabras normalizadas de un texto (sin acentos ni signos). */
function palabras(s: string): string[] {
  return normal(s).split(" ").filter(Boolean);
}

/**
 * Índice del fragmento donde empieza (o termina) una frase en la página, o -1. Busca la frase
 * completa y, si no está, sus primeras (o últimas) palabras, hasta un mínimo de 3.
 */
export function ubicarFrase(textos: Pick<TextoPosicionado, "texto">[], frase: string, buscar: "inicio" | "fin"): number {
  const todas = palabras(frase);
  const objetivo = buscar === "inicio" ? todas.slice(0, 12) : todas.slice(-12);
  if (objetivo.length === 0) return -1;
  // Cada palabra de la página con el fragmento al que pertenece.
  const lista: { p: string; i: number }[] = [];
  textos.forEach((t, i) => palabras(t.texto).forEach((p) => lista.push({ p, i })));
  for (let n = objetivo.length; n >= Math.min(3, objetivo.length); n--) {
    const parte = buscar === "inicio" ? objetivo.slice(0, n) : objetivo.slice(objetivo.length - n);
    for (let k = 0; k + parte.length <= lista.length; k++) {
      if (parte.every((p, j) => lista[k + j].p === p)) return buscar === "inicio" ? lista[k].i : lista[k + parte.length - 1].i;
    }
  }
  return -1;
}

// Rótulos de otras secciones del libro que no son parte de la lectura (actividades, trabajo en
// familia, prácticas, ejercicios, evaluaciones…): el recorte termina antes de ellos.
const SECCION_AJENA =
  /^(actividades?|en familia|con tu familia|trabajo en familia|practicas?|practica de laboratorio|experimento|ejercicios|ejercicios (adicionales|de repaso|de reforzamiento|de practica)|evaluacion|evaluacion diagnostica|autoevaluacion|coevaluacion|que se|que aprendi|recupera lo que sabes|resuelve|aplica|aplica lo aprendido|integra lo aprendido|pon a prueba lo aprendido|manos a la obra|proyecto|glosario|bibliografia)$/;
const SECCION_AJENA_NUMERADA = /^(actividad(es)?|practica|ejercicios?|proyecto) \d+\b/;

/** El fragmento es el rótulo de otra sección del libro (p. ej. "Actividades", "Actividad 3. …", "En familia"). */
export function esSeccionAjena(texto: string): boolean {
  const n = normal(texto).replace(/^\d+ /, "");
  if (!n) return false;
  return (n.length <= 40 && SECCION_AJENA.test(n)) || (n.length <= 80 && SECCION_AJENA_NUMERADA.test(n));
}

/**
 * Rectángulo de cada página que contiene solo el texto de la lectura: en la primera página desde
 * el renglón donde empieza, en la última hasta el renglón donde termina, sin encabezados ni
 * números de página y sin los márgenes vacíos. null = la página completa (sin texto que ubicar).
 */
export function cajasRecorte(paginas: PaginaPosicionada[], inicio = "", fin = ""): (CajaRecorte | null)[] {
  return paginas.map((pag, n) => {
    const { caja } = pag;
    const altoPagina = caja.y1 - caja.y0;
    if (!pag.textos.length || altoPagina <= 0) return null;
    let arriba = Infinity;
    let abajo = -Infinity;
    if (n === 0 && inicio) {
      const i = ubicarFrase(pag.textos, inicio, "inicio");
      if (i >= 0) arriba = pag.textos[i].y + pag.textos[i].alto;
    }
    if (n === paginas.length - 1 && fin) {
      const i = ubicarFrase(pag.textos, fin, "fin");
      if (i >= 0) abajo = pag.textos[i].y;
    }
    // La lectura termina antes del primer rótulo de otra sección que aparezca debajo de su inicio
    // (aunque la IA haya dado un final que se pasa). En la primera página solo si se ubicó el inicio;
    // en las de en medio no se busca (la lectura sigue completa).
    const ultima = n === paginas.length - 1;
    if ((n === 0 && arriba < Infinity) || (n > 0 && ultima)) {
      const rotulos = pag.textos.filter((t) => t.y < arriba - 2 && esSeccionAjena(t.texto));
      if (rotulos.length) {
        const primero = Math.max(...rotulos.map((t) => t.y));
        abajo = Math.max(abajo, primero + 3);
      }
    }
    // Si las frases quedaron al revés (o fuera de orden), no se recorta verticalmente.
    if (arriba < abajo) {
      arriba = Infinity;
      abajo = -Infinity;
    }
    const tolerancia = 2;
    const dentro = pag.textos.filter((t) => {
      if (!t.texto.trim()) return false;
      if (t.y > arriba + tolerancia || t.y < abajo - tolerancia) return false;
      // Encabezados y números de página: textos cortos en las franjas de arriba o de abajo.
      const relativa = (t.y - caja.y0) / altoPagina;
      const enFranja = relativa > 1 - FRANJA_CABECERA || relativa < FRANJA_CABECERA;
      return !(enFranja && t.texto.trim().length < 60);
    });
    if (!dentro.length) return null;
    const x0 = Math.max(caja.x0, Math.min(...dentro.map((t) => t.x)) - MARGEN_RECORTE);
    const x1 = Math.min(caja.x1, Math.max(...dentro.map((t) => t.x + t.ancho)) + MARGEN_RECORTE);
    const y0 = Math.max(caja.y0, Math.min(...dentro.map((t) => t.y)) - MARGEN_RECORTE);
    const y1 = Math.min(caja.y1, Math.max(...dentro.map((t) => t.y + t.alto)) + MARGEN_RECORTE);
    if (x1 - x0 < 20 || y1 - y0 < 20) return null;
    return { x: x0, y: y0, ancho: x1 - x0, alto: y1 - y0 };
  });
}

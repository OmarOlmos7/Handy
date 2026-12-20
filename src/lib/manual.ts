// "Creación manual" de actividades: el profesor escribe la estructura (secciones) y arma a mano el
// contenido (texto, fórmulas, tablas, imágenes, videos, archivos y ligas) y los reactivos. Todo se
// guarda en `Actividad.manual`; al guardar, el código lo vuelve reactivos numerados y recursos de
// tipo "contenido" que se muestran encima del reactivo que sigue, en la hoja y en la plataforma.
import type { BloqueManual, ColorRecuadro, FormatoActividad, Reactivo, ReactivoManual, RecursoActividad, SeccionManual, TipoBloqueManual, TipoReactivo } from "./tipos";
import { claseDeArchivo } from "./contenido";

export const MAX_SECCIONES = 20;
export const MAX_BLOQUES = 150;
export const MAX_TEXTO = 6000;
export const MAX_FILAS = 30;
export const MAX_COLUMNAS = 10;
export const MAX_OPCIONES = 10;

export const TIPOS_BLOQUE: TipoBloqueManual[] = ["titulo", "texto", "ecuacion", "tabla", "imagen", "video", "archivo", "liga", "recuadro", "reactivo"];

/** Colores del recuadro, en el orden del selector del editor. */
export const COLORES_RECUADRO: ColorRecuadro[] = ["ambar", "azul", "verde", "morado", "gris"];
export const MAX_ETIQUETA = 60;

/**
 * Tipos de reactivo del selector del editor, en el orden en que se muestran: en plataforma, los que
 * se responden en la app; en la hoja impresa, los que el alumno contesta en papel.
 */
export const TIPOS_MANUAL: Record<FormatoActividad, TipoReactivo[]> = {
  manuscrita: ["verdadero_falso", "opcion_multiple", "completar", "abierto", "relacion_columnas", "desarrollo", "carga_archivo"],
  plataforma: ["verdadero_falso", "opcion_multiple", "seleccion_multiple", "completar", "abierto", "relacion_columnas", "orden", "numerica", "desarrollo", "relacion_imagenes"],
};

/** Tipos que se aceptan al guardar: los del selector y los que ya no se muestran pero pueden estar guardados. */
export const TIPOS_VALIDOS_MANUAL: Record<FormatoActividad, TipoReactivo[]> = {
  manuscrita: TIPOS_MANUAL.manuscrita,
  plataforma: [...TIPOS_MANUAL.plataforma, "si_no", "carga_archivo"],
};

const ESPACIO = "________";

/**
 * Llena el espacio: el profesor escribe las respuestas entre corchetes ("es [París|Paris]"). Devuelve
 * el enunciado con un espacio en blanco en cada corchete y la respuesta de cada espacio (variantes
 * separadas por " / "). Lo que va entre $…$ (fórmulas) no se toca.
 */
export function espaciosDeTexto(texto: string): { enunciado: string; respuestas: string[] } {
  const respuestas: string[] = [];
  const enunciado = texto
    .split(/(\$\$[\s\S]*?\$\$|\$[^$]*\$)/)
    .map((parte, i) =>
      i % 2 === 1
        ? parte
        : parte.replace(/\[([^\[\]]{1,200})\]/g, (_, dentro: string) => {
            const variantes = dentro
              .split(/\s*\|\s*/)
              .map((v) => v.trim())
              .filter(Boolean);
            if (!variantes.length) return ESPACIO;
            respuestas.push(variantes.join(" / "));
            return ESPACIO;
          }),
    )
    .join("");
  return { enunciado, respuestas };
}

/** Carpeta de los archivos del editor: la ven el profesor y los alumnos del curso. */
export const carpetaManual = (actividadId: string) => `actividades/${actividadId}/recursos/manual`;

const corto = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

/**
 * Secciones a partir de la estructura que escribió el profesor: un renglón por sección. Se quitan
 * viñetas y numeración ("1.", "a)", "-", "Sección 2:") y lo que va después de ":" o " - " queda
 * como guía de la sección. Sin renglones útiles, una sola sección con el título de la actividad.
 */
export function seccionesDeEstructura(estructura: string, tituloActividad = ""): SeccionManual[] {
  const renglones = estructura
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/^([-*•·]+|\(?\d+[.)-]|\(?[a-zA-Z][.)])\s*/, "").trim())
    .filter((l) => l.length > 1)
    .slice(0, MAX_SECCIONES);
  if (!renglones.length) return [{ id: "s1", titulo: tituloActividad.slice(0, 120), bloques: [] }];
  return renglones.map((l, i) => {
    const m = l.match(/^(.{2,80}?)\s*(?::|\s[-–—]\s)\s*(.+)$/);
    const titulo = (m ? m[1] : l).slice(0, 120);
    const guia = m ? m[2].slice(0, 400) : undefined;
    return { id: `s${i + 1}`, titulo, ...(guia ? { guia } : {}), bloques: [] };
  });
}

/** Dirección web segura (solo http y https), o undefined. */
export function urlSegura(v: unknown): string | undefined {
  if (typeof v !== "string" || !v.trim()) return undefined;
  const texto = v.trim().slice(0, 1000);
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(texto) ? texto : `https://${texto}`);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** Dirección para incrustar un video de YouTube o Vimeo; undefined si es otro sitio. */
export function videoIncrustado(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    let id: string | null | undefined;
    if (host === "youtu.be") id = u.pathname.split("/")[1];
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)?.[1];
    }
    if (id && /^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const v = u.pathname.match(/(\d{5,12})/)?.[1];
      if (v) return `https://player.vimeo.com/video/${v}`;
    }
  } catch {
    // Dirección inválida: no se incrusta.
  }
  return undefined;
}

/** Ruta de un archivo de la carpeta del editor de la actividad, o undefined. */
function archivoDeCarpeta(v: unknown, carpeta: string): string | undefined {
  return typeof v === "string" && v.startsWith(`${carpeta}/`) && !v.includes("..") ? v : undefined;
}

function normalizarReactivo(x: unknown, formato: FormatoActividad, carpeta: string): ReactivoManual | undefined {
  if (!x || typeof x !== "object") return undefined;
  const r = x as Record<string, unknown>;
  const tipo = TIPOS_VALIDOS_MANUAL[formato].includes(r.tipo as TipoReactivo) ? (r.tipo as TipoReactivo) : undefined;
  if (!tipo) return undefined;
  const puntos = Math.max(0, Math.min(1000, Math.round((Number(r.puntos) || 0) * 100) / 100));
  const opciones = Array.isArray(r.opciones) ? r.opciones.slice(0, MAX_OPCIONES).map((o) => corto(o, 500)) : undefined;
  const correctas = Array.isArray(r.correctas)
    ? [...new Set(r.correctas.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n < (opciones?.length ?? 0)))]
    : undefined;
  const pares = Array.isArray(r.pares)
    ? r.pares.slice(0, MAX_OPCIONES).map((x) => {
        const p = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
        const archivo = tipo === "relacion_imagenes" ? archivoDeCarpeta(p.archivo, carpeta) : undefined;
        const clase = archivo ? claseDeArchivo(archivo) : undefined;
        return {
          a: corto(p.a, 300),
          b: corto(p.b, 300),
          ...(archivo && clase === "imagen" ? { archivo, nombre: corto(p.nombre, 200) || archivo.split("/").at(-1) } : {}),
        };
      })
    : undefined;
  const tolerancia = Number(r.tolerancia);
  const lineas = Math.round(Number(r.lineas));
  return {
    tipo,
    enunciado: corto(r.enunciado, MAX_TEXTO),
    puntos,
    ...(opciones ? { opciones } : {}),
    ...(correctas ? { correctas } : {}),
    ...(pares ? { pares } : {}),
    ...(typeof r.respuesta === "string" ? { respuesta: r.respuesta.slice(0, 2000) } : {}),
    ...(Number.isFinite(tolerancia) && tolerancia > 0 ? { tolerancia } : {}),
    ...(lineas >= 1 && lineas <= 45 ? { lineas } : {}),
  };
}

function normalizarBloque(x: unknown, carpeta: string, formato: FormatoActividad, i: number): BloqueManual | undefined {
  if (!x || typeof x !== "object") return undefined;
  const b = x as Record<string, unknown>;
  const tipo = TIPOS_BLOQUE.includes(b.tipo as TipoBloqueManual) ? (b.tipo as TipoBloqueManual) : undefined;
  if (!tipo) return undefined;
  const id = typeof b.id === "string" && /^[\w-]{1,40}$/.test(b.id) ? b.id : `b${i + 1}`;
  const bloque: BloqueManual = { id, tipo };
  if (typeof b.texto === "string") bloque.texto = b.texto.slice(0, MAX_TEXTO);
  if (tipo === "recuadro") {
    bloque.etiqueta = corto(b.etiqueta, MAX_ETIQUETA);
    bloque.color = COLORES_RECUADRO.includes(b.color as ColorRecuadro) ? (b.color as ColorRecuadro) : "azul";
  }
  if (tipo === "video" || tipo === "liga") bloque.url = urlSegura(b.url);
  if (tipo === "imagen" || tipo === "video" || tipo === "archivo") {
    // Solo archivos de la carpeta del editor de esta actividad (los sube /api/actividades/[id]/manual).
    const archivo = archivoDeCarpeta(b.archivo, carpeta);
    const clase = archivo ? claseDeArchivo(archivo) : undefined;
    if (archivo && clase) {
      bloque.archivo = archivo;
      bloque.clase = clase;
      bloque.nombre = corto(b.nombre, 200) || archivo.split("/").at(-1);
    }
  }
  if (tipo === "tabla") {
    const filas = Array.isArray(b.tabla) ? b.tabla.slice(0, MAX_FILAS) : [];
    const columnas = Math.min(MAX_COLUMNAS, Math.max(1, ...filas.map((f) => (Array.isArray(f) ? f.length : 0))));
    bloque.tabla = (filas.length ? filas : [[""]]).map((f) => Array.from({ length: columnas }, (_, k) => corto(Array.isArray(f) ? f[k] : "", 500)));
  }
  if (tipo === "reactivo") {
    const r = normalizarReactivo(b.reactivo, formato, carpeta);
    if (!r) return undefined;
    bloque.reactivo = r;
  }
  return bloque;
}

/** Secciones que manda el editor, revisadas: tipos válidos, largos máximos y archivos de esta actividad. */
export function normalizarSecciones(entrada: unknown, actividadId: string, formato: FormatoActividad): SeccionManual[] {
  if (!Array.isArray(entrada)) return [];
  const carpeta = carpetaManual(actividadId);
  let total = 0;
  return entrada.slice(0, MAX_SECCIONES).flatMap((x, i) => {
    if (!x || typeof x !== "object") return [];
    const s = x as Record<string, unknown>;
    const bloques: BloqueManual[] = [];
    for (const [k, b] of (Array.isArray(s.bloques) ? s.bloques : []).entries()) {
      if (total >= MAX_BLOQUES) break;
      const limpio = normalizarBloque(b, carpeta, formato, k);
      if (limpio) {
        bloques.push(limpio);
        total += 1;
      }
    }
    const guia = corto(s.guia, 400);
    return [{ id: typeof s.id === "string" && /^[\w-]{1,40}$/.test(s.id) ? s.id : `s${i + 1}`, titulo: corto(s.titulo, 120), ...(guia ? { guia } : {}), bloques }];
  });
}

/** Barajado fijo (el mismo cada vez) para que el orden correcto no sea el que se muestra. */
function barajar<T>(xs: T[], semilla: number): T[] {
  const r = [...xs];
  let s = (semilla * 9301 + 49297) % 233280 || 7;
  for (let i = r.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    [r[i], r[j]] = [r[j], r[i]];
  }
  // Si quedó igual y hay más de uno, se rota para que no coincida con la clave.
  if (r.length > 1 && r.every((x, i) => x === xs[i])) r.push(r.shift()!);
  return r;
}

const letra = (i: number) => String.fromCharCode(97 + i);

/** Reactivo de la actividad a partir del que armó el profesor. */
export function reactivoDeManual(m: ReactivoManual, numero: number, tema: string): Reactivo {
  const base: Reactivo = { numero, tipo: m.tipo, enunciado: m.enunciado.trim(), respuesta: "", puntos: m.puntos, tema, habilidad: "", pagina: 1 };
  const opciones = (m.opciones ?? []).map((o) => o.trim()).filter(Boolean);
  switch (m.tipo) {
    case "opcion_multiple":
    case "seleccion_multiple": {
      // Las correctas se cuentan sobre las opciones con texto (las vacías se quitan).
      const conTexto = (m.opciones ?? []).map((o, i) => ({ o: o.trim(), i })).filter((x) => x.o);
      const correctas = conTexto.flatMap((x, k) => ((m.correctas ?? []).includes(x.i) ? [letra(k)] : []));
      return {
        ...base,
        opciones: conTexto.map((x, k) => `${letra(k)}) ${x.o}`),
        respuesta: m.tipo === "opcion_multiple" ? (correctas[0] ?? "") : correctas.join(", "),
      };
    }
    case "orden": {
      const mezcladas = barajar(
        opciones.map((o, i) => ({ o, i })),
        numero,
      );
      return {
        ...base,
        opciones: mezcladas.map((x, k) => `${letra(k)}) ${x.o}`),
        // Clave: las letras de la lista mezclada en el orden correcto.
        respuesta: opciones.map((_, i) => letra(mezcladas.findIndex((x) => x.i === i))).join(", "),
      };
    }
    case "relacion_columnas": {
      const pares = (m.pares ?? []).filter((p) => p.a.trim() && p.b.trim());
      const mezcladas = barajar(
        pares.map((p, i) => ({ b: p.b.trim(), i })),
        numero,
      );
      return {
        ...base,
        columnaA: pares.map((p) => p.a.trim()),
        columnaB: mezcladas.map((x, k) => `${letra(k)}) ${x.b}`),
        respuesta: pares.map((_, i) => `${i + 1}-${letra(mezcladas.findIndex((x) => x.i === i))}`).join(", "),
      };
    }
    case "relacion_imagenes": {
      // Cada elemento con su imagen; las imágenes se mezclan y la clave dice qué letra le toca.
      const pares = (m.pares ?? []).filter((p) => p.a.trim() && p.archivo);
      const mezcladas = barajar(
        pares.map((p, i) => ({ p, i })),
        numero,
      );
      return {
        ...base,
        columnaA: pares.map((p) => p.a.trim()),
        imagenes: mezcladas.map((x) => ({ svg: "", descripcion: x.p.b.trim(), archivo: x.p.archivo })),
        respuesta: pares.map((_, i) => `${i + 1}-${letra(mezcladas.findIndex((x) => x.i === i))}`).join(", "),
      };
    }
    case "completar": {
      const { enunciado, respuestas } = espaciosDeTexto(m.enunciado.trim());
      return { ...base, enunciado, respuesta: respuestas.join(" | "), espacios: respuestas.length };
    }
    case "verdadero_falso":
      return { ...base, respuesta: m.respuesta === "F" ? "F" : m.respuesta === "V" ? "V" : "" };
    case "si_no":
      return { ...base, respuesta: m.respuesta === "No" ? "No" : m.respuesta === "Sí" ? "Sí" : "" };
    case "numerica":
      return { ...base, respuesta: (m.respuesta ?? "").trim(), ...(m.tolerancia ? { tolerancia: m.tolerancia } : {}) };
    default:
      // Abierto, desarrollo y carga de archivo: la respuesta esperada (opcional) y el espacio en la hoja.
      return { ...base, respuesta: (m.respuesta ?? "").trim(), ...(m.lineas ? { lineas: m.lineas } : {}) };
  }
}

/** Texto plano de los bloques de contenido (para que la IA sepa qué leyó el alumno al resolver o evaluar). */
export function textoDeBloques(bloques: BloqueManual[]): string {
  return bloques
    .map((b) => {
      switch (b.tipo) {
        case "titulo":
        case "texto":
          return b.texto ?? "";
        case "ecuacion":
          return b.texto ? `$$${b.texto}$$` : "";
        case "tabla":
          return (b.tabla ?? []).map((f) => `| ${f.join(" | ")} |`).join("\n");
        case "imagen":
          return `[Imagen${b.texto ? `: ${b.texto}` : ""}]`;
        case "video":
          return `[Video${b.texto ? `: ${b.texto}` : ""}]`;
        case "archivo":
          return `[Archivo: ${b.nombre ?? ""}${b.texto ? ` — ${b.texto}` : ""}]`;
        case "liga":
          return `[Liga: ${b.texto || b.url || ""}]`;
        case "recuadro":
          return [b.etiqueta, b.texto].filter((x) => x?.trim()).join(": ");
        default:
          return "";
      }
    })
    .filter((x) => x.trim())
    .join("\n");
}

/** true si el bloque tiene algo que mostrar. */
function conContenido(b: BloqueManual): boolean {
  if (b.tipo === "tabla") return (b.tabla ?? []).some((f) => f.some((c) => c.trim()));
  if (b.tipo === "imagen" || b.tipo === "archivo") return Boolean(b.archivo);
  if (b.tipo === "video") return Boolean(b.archivo || b.url);
  if (b.tipo === "liga") return Boolean(b.url);
  if (b.tipo === "recuadro") return Boolean(b.texto?.trim() || b.etiqueta?.trim());
  return Boolean(b.texto?.trim());
}

/**
 * Reactivos numerados y recursos "contenido" de las secciones. El contenido que va antes de un
 * reactivo (incluido el título de su sección) se vuelve un recurso que se muestra encima de él; lo
 * que queda al final, sin reactivo después, es un recurso sin reactivo que se muestra al cierre.
 */
export function compilarManual(secciones: SeccionManual[], temaPorOmision = ""): { reactivos: Reactivo[]; recursos: RecursoActividad[] } {
  const reactivos: Reactivo[] = [];
  const recursos: RecursoActividad[] = [];
  let pendiente: BloqueManual[] = [];
  const cerrar = () => {
    const bloques = pendiente.filter(conContenido);
    pendiente = [];
    if (!bloques.length) return undefined;
    const id = `m${recursos.length + 1}`;
    const titulo = bloques.find((b) => b.tipo === "titulo")?.texto?.trim() ?? "";
    recursos.push({ id, tipo: "contenido", titulo, bloques, texto: textoDeBloques(bloques) });
    return id;
  };
  for (const s of secciones) {
    if (s.titulo.trim()) pendiente.push({ id: `${s.id}-titulo`, tipo: "titulo", texto: s.titulo.trim() });
    for (const b of s.bloques) {
      if (b.tipo !== "reactivo") {
        pendiente.push(b);
        continue;
      }
      if (!b.reactivo || !b.reactivo.enunciado.trim()) continue;
      const recurso = cerrar();
      const r = reactivoDeManual(b.reactivo, reactivos.length + 1, s.titulo.trim() || temaPorOmision);
      reactivos.push(recurso ? { ...r, recurso } : r);
    }
  }
  cerrar();
  return { reactivos, recursos };
}

/** Recursos "contenido" que no acompañan a ningún reactivo (van al final de la actividad). */
export function recursosAlFinal<R extends { id: string; tipo: string }>(recursos: R[], reactivos: { recurso?: string }[]): R[] {
  return recursos.filter((x) => x.tipo === "contenido" && !reactivos.some((r) => r.recurso === x.id));
}

/** Suma de puntos de los reactivos armados a mano. */
export function puntosManual(secciones: SeccionManual[]): number {
  return secciones.reduce((s, x) => s + x.bloques.reduce((t, b) => t + (b.tipo === "reactivo" && b.reactivo ? b.reactivo.puntos : 0), 0), 0);
}

// "Cargar reactivos a plataforma": el profesor sube un examen ya hecho (PDF, fotos o Word) y la IA
// transcribe sus reactivos respetando el tipo de respuesta. Aquí, sin IA ni servidor: el esquema de
// lo que devuelve la IA, su limpieza (tipos, letras, claves, puntos) y las cajas de recorte de las
// imágenes y lecturas que se conservan del documento.
import { z } from "zod";
import { letras } from "./calificar";
import { puntosPorPregunta } from "./contenido";
import { letra, sinLetra } from "./plataforma";
import type { Reactivo, RecursoActividad, TipoReactivo, TipoRecurso } from "./tipos";

/** Páginas del examen que se leen como máximo (cada página va a la IA como imagen). */
export const MAX_PAGINAS_IMPORTAR = 20;
/** Archivos del examen (PDF, fotos, Word) y audios o videos que se suben a la vez. */
export const MAX_ARCHIVOS_IMPORTAR = 10;
export const MAX_AUDIOS_IMPORTAR = 8;
/** Reactivos que se cargan como máximo. */
export const MAX_REACTIVOS_IMPORTAR = 80;

/** Tipos que la IA puede elegir al transcribir (luego se guardan como tipos de la app). */
export const TIPOS_IMPORTAR = [
  "verdadero_falso",
  "si_no",
  "opcion_multiple",
  "seleccion_multiple",
  "relacion_columnas",
  "orden",
  "numerica",
  "texto_corto",
  "texto_largo",
  "desarrollo",
  "carga_archivo",
  "grabacion_voz",
] as const;
export type TipoImportado = (typeof TIPOS_IMPORTAR)[number];

const EsquemaCaja = {
  /** Página (1, 2…) del examen donde está la región; 0 si no hay. */
  pagina: z.number().int(),
  x: z.number(),
  y: z.number(),
  ancho: z.number(),
  alto: z.number(),
};

export const EsquemaImportada = z.object({
  instrucciones: z.array(z.string()),
  recursos: z.array(
    z.object({
      clave: z.string(),
      tipo: z.enum(["audio", "lectura", "imagen"]),
      titulo: z.string(),
      texto: z.string(),
      /** Número del audio que subió el profesor (1, 2…); 0 si no corresponde ninguno. */
      audio: z.number().int(),
      ...EsquemaCaja,
    }),
  ),
  reactivos: z.array(
    z.object({
      tipo: z.enum(TIPOS_IMPORTAR),
      enunciado: z.string(),
      opciones: z.array(z.string()),
      columnaA: z.array(z.string()),
      columnaB: z.array(z.string()),
      respuesta: z.string(),
      puntos: z.number(),
      tema: z.string(),
      habilidad: z.string(),
      recurso: z.string(),
      figuras: z.array(z.object({ etiqueta: z.string(), ...EsquemaCaja })),
    }),
  ),
  omitidas: z.array(z.string()),
});
export type SalidaImportada = z.infer<typeof EsquemaImportada>;

/** Región de una página del examen, en fracciones de su ancho y alto (0 a 1). */
export interface CajaRecorte {
  pagina: number;
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

/** Recurso listo para guardar, con la región de la página que hay que recortar (si la hay). */
export interface RecursoImportado extends RecursoActividad {
  /** Número del audio subido que le corresponde (1, 2…). */
  audio?: number;
  recorte?: CajaRecorte;
  /** Regiones de las páginas siguientes cuando la lectura continúa ("Premier texte (2/2)"). */
  recortesExtra?: CajaRecorte[];
}

/** Título sin la marca de continuación ("Premier texte (2/2)" → "Premier texte"). */
export function tituloBase(titulo: string): { base: string; parte?: number } {
  const m = titulo.trim().match(/^(.*?)\s*\((\d+)\s*\/\s*\d+\)\s*$/);
  return m ? { base: m[1].trim(), parte: Number(m[2]) } : { base: titulo.trim() };
}

export interface ImportadaNormalizada {
  instrucciones: string[];
  recursos: RecursoImportado[];
  reactivos: Reactivo[];
  /** Figuras de cada reactivo por recortar (mismo orden que `reactivos`). */
  figuras: { etiqueta: string; recorte: CajaRecorte }[][];
  omitidas: string[];
}

const limitar = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));

/**
 * Caja válida dentro de la página, con un margen pequeño para no cortar bordes. Acepta fracciones
 * (0 a 1) o porcentajes (0 a 100). Sin página válida o sin tamaño, undefined.
 */
export function cajaValida(c: { pagina: number; x: number; y: number; ancho: number; alto: number }, paginas: number, margen = 0.012): CajaRecorte | undefined {
  if (!Number.isInteger(c.pagina) || c.pagina < 1 || c.pagina > paginas) return undefined;
  const escala = Math.max(c.x, c.y, c.ancho, c.alto) > 1.5 ? 100 : 1;
  let x = c.x / escala;
  let y = c.y / escala;
  let ancho = c.ancho / escala;
  let alto = c.alto / escala;
  if (!(ancho > 0.02) || !(alto > 0.02)) return undefined;
  x = limitar(x - margen, 0, 1);
  y = limitar(y - margen, 0, 1);
  ancho = limitar(ancho + 2 * margen, 0.03, 1 - x);
  alto = limitar(alto + 2 * margen, 0.03, 1 - y);
  if (ancho < 0.03 || alto < 0.03) return undefined;
  const r = (n: number) => Math.round(n * 1000) / 1000;
  return { pagina: c.pagina, x: r(x), y: r(y), ancho: r(ancho), alto: r(alto) };
}

/** Palabras que significan "verdadero" o "falso" en los idiomas de la app. */
const VERDADERO = /^(v|t|w|s|verdadero|verdadera|cierto|true|vrai|wahr|richtig|sim|是|正|○)/i;
const FALSO = /^(f|n|falso|falsa|false|faux|falsch|não|nao|否|誤|×)/i;

/** Clave de verdadero/falso como la guarda la app ("V" o "F"); vacía si no se reconoce. */
export function claveVF(texto: string): string {
  const t = texto.trim().replace(/^[("'«]+/, "");
  if (!t) return "";
  if (FALSO.test(t)) return "F";
  if (VERDADERO.test(t)) return "V";
  return "";
}

/** Letras de una clave; si viene con números ("1, 3") los cambia por letras ("a, c"). */
function letrasDeClave(texto: string): string[] {
  const t = texto.trim();
  if (/^\d+(\s*[,;y]\s*\d+)*$/.test(t)) return t.split(/\s*[,;y]\s*/).map((n) => letra(Number(n) - 1));
  return letras(t);
}

/** Opciones con su letra ("a) …"), aunque el examen las numere ("1. …") o use casillas. */
export function conLetras(opciones: string[]): string[] {
  return opciones
    .map((o) => sinLetra(o.replace(/^[☐□■◻◯○●•\-–]\s*/, "")))
    .filter(Boolean)
    .map((o, i) => `${letra(i)}) ${o}`);
}

/** Columna A numerada ("1. …"). */
function numeradas(xs: string[]): string[] {
  return xs
    .map((x) => sinLetra(x.replace(/^\(?\d+[.)]\s*/, "")))
    .filter(Boolean)
    .map((x, i) => `${i + 1}. ${x}`);
}

const TIPO_APP: Record<TipoImportado, TipoReactivo> = {
  verdadero_falso: "verdadero_falso",
  si_no: "si_no",
  opcion_multiple: "opcion_multiple",
  seleccion_multiple: "seleccion_multiple",
  relacion_columnas: "relacion_columnas",
  orden: "orden",
  numerica: "numerica",
  texto_corto: "abierto",
  texto_largo: "abierto",
  desarrollo: "desarrollo",
  carga_archivo: "carga_archivo",
  grabacion_voz: "carga_archivo",
};

/** Clave del reactivo en el formato con que se califica por código. */
export function claveImportada(tipo: TipoImportado, respuesta: string, opciones: string[]): string {
  const t = respuesta.trim();
  if (!t) return "";
  switch (tipo) {
    case "verdadero_falso":
      return claveVF(t);
    case "si_no":
      return /^(s|y|o|j|是)/i.test(t) ? "Sí" : /^(n|não|否)/i.test(t) ? "No" : "";
    case "opcion_multiple": {
      const l = letrasDeClave(t)[0];
      return l && l.charCodeAt(0) - 97 < opciones.length ? l : "";
    }
    case "seleccion_multiple":
    case "orden": {
      const ls = letrasDeClave(t).filter((l) => l.charCodeAt(0) - 97 < opciones.length);
      return ls.join(", ");
    }
    default:
      return t.slice(0, 4000);
  }
}

/** Limpia lo que transcribió la IA y lo deja como reactivos y recursos de la app. */
export function normalizarImportada(salida: SalidaImportada, datos: { paginas: number; audios: number; escala: number }): ImportadaNormalizada {
  // Recursos: ids propios (r1, r2…) y las claves de la IA para enlazar los reactivos.
  const ids = new Map<string, string>();
  const recursos: RecursoImportado[] = [];
  for (const x of salida.recursos) {
    const clave = x.clave.trim();
    if (!clave || ids.has(clave)) continue;
    const id = `r${recursos.length + 1}`;
    const tipo: TipoRecurso = x.tipo;
    const recorte = tipo === "audio" ? undefined : cajaValida(x, datos.paginas);
    // Con recorte de la página se conserva el original tal cual: sin transcripción ni descripción.
    const texto = recorte ? "" : x.texto.trim().slice(0, 20_000);
    // Una lectura o imagen sin texto ni región no sirve de nada.
    if (tipo !== "audio" && !texto && !recorte) continue;
    // Continuación de una lectura en otra página: se une al recurso anterior como otro recorte.
    const { base, parte } = tituloBase(x.titulo);
    const previo = recursos.at(-1);
    if (tipo === "lectura" && recorte && parte && parte > 1 && previo?.tipo === "lectura" && previo.recorte && tituloBase(previo.titulo).base === base) {
      previo.titulo = base || previo.titulo;
      previo.recortesExtra = [...(previo.recortesExtra ?? []), recorte].slice(0, 5);
      ids.set(clave, previo.id);
      continue;
    }
    ids.set(clave, id);
    recursos.push({
      id,
      tipo,
      titulo: (parte === 1 ? base : x.titulo.trim()).slice(0, 160) || clave,
      texto: texto || undefined,
      audio: tipo === "audio" && x.audio >= 1 && x.audio <= datos.audios ? x.audio : undefined,
      recorte,
    });
  }

  const elegidos = salida.reactivos.filter((r) => r.enunciado.trim() || r.opciones.length || r.columnaA.length).slice(0, MAX_REACTIVOS_IMPORTAR);
  // Puntos: los del examen; si no trae ninguno, se reparte la escala entre todos.
  const conPuntos = elegidos.some((r) => r.puntos > 0);
  const repartidos = conPuntos ? [] : puntosPorPregunta(elegidos.length, datos.escala);
  const figuras: ImportadaNormalizada["figuras"] = [];
  const reactivos = elegidos.map((r, i): Reactivo => {
    const tipo = TIPO_APP[r.tipo];
    const opciones = ["opcion_multiple", "seleccion_multiple", "orden"].includes(tipo) ? conLetras(r.opciones) : undefined;
    const relacion = tipo === "relacion_columnas";
    figuras.push(
      r.figuras
        .map((f) => ({ etiqueta: f.etiqueta.trim().slice(0, 40), recorte: cajaValida(f, datos.paginas) }))
        .filter((f): f is { etiqueta: string; recorte: CajaRecorte } => Boolean(f.recorte))
        .slice(0, 8),
    );
    return {
      numero: i + 1,
      tipo,
      enunciado: r.enunciado.trim().slice(0, 4000),
      respuesta: claveImportada(r.tipo, r.respuesta, opciones ?? []),
      puntos: conPuntos ? (r.puntos > 0 ? Math.round(r.puntos * 100) / 100 : 1) : (repartidos[i] ?? 1),
      tema: r.tema.trim().slice(0, 120),
      habilidad: r.habilidad.trim().slice(0, 120),
      pagina: 1,
      opciones: opciones?.length ? opciones : undefined,
      columnaA: relacion ? numeradas(r.columnaA) : undefined,
      columnaB: relacion ? conLetras(r.columnaB) : undefined,
      lineas: r.tipo === "texto_corto" ? 3 : r.tipo === "texto_largo" ? 10 : 0,
      grabacion: r.tipo === "grabacion_voz" || undefined,
      recurso: ids.get(r.recurso.trim()),
    };
  });
  return {
    instrucciones: salida.instrucciones.map((t) => t.trim()).filter(Boolean).slice(0, 6),
    recursos,
    reactivos,
    figuras,
    omitidas: salida.omitidas.map((t) => t.trim()).filter(Boolean).slice(0, 10),
  };
}

/**
 * Grupos de reactivos seguidos que comparten recurso, para mostrar el recurso una sola vez encima
 * de ellos. Los reactivos sin recurso van en grupos de uno.
 */
export function gruposPorRecurso<R extends { recurso?: string }>(reactivos: R[]): { recurso?: string; reactivos: R[] }[] {
  const grupos: { recurso?: string; reactivos: R[] }[] = [];
  for (const r of reactivos) {
    const ultimo = grupos.at(-1);
    if (r.recurso && ultimo?.recurso === r.recurso) ultimo.reactivos.push(r);
    else grupos.push({ recurso: r.recurso, reactivos: [r] });
  }
  return grupos;
}

/** Recursos de audio sin archivo: el profesor debe subirlos antes de publicar. */
export function audiosFaltantes(recursos: RecursoActividad[] | undefined): RecursoActividad[] {
  return (recursos ?? []).filter((r) => r.tipo === "audio" && !r.archivo);
}

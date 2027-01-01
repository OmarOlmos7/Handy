// Producciones escritas en plataforma (respuestas de texto largo): la IA copia los fragmentos del
// texto del alumno que tienen errores o que muestran cada criterio de la rúbrica, y aquí el código
// los ubica en el texto (posición de inicio y fin) para subrayarlos y numerarlos como en una hoja
// corregida a mano.
import { criteriosDelReactivo, produccionesEscritas, puntosPorElemento } from "./elementos";
import type { Actividad, Reactivo, ResultadoReactivo, TramoTexto } from "./tipos";

/** Máximo de errores subrayados por reactivo (como en las hojas). */
export const MAX_ERRORES_TEXTO = 8;
const LARGO_COMENTARIO = 120;

/**
 * true si la respuesta es una producción escrita: un reactivo abierto que la actividad considera
 * redacción (ver `produccionesEscritas`) y que el alumno contestó. Las preguntas de comprensión no
 * se corrigen como redacción.
 */
export function esTextoLargo(actividad: Pick<Actividad, "criterios" | "reactivos">, r: Pick<Reactivo, "numero" | "tipo">, texto: string | undefined): boolean {
  if (r.tipo !== "abierto" || !texto?.trim()) return false;
  return produccionesEscritas(actividad).has(r.numero);
}

/** Texto para comparar: minúsculas, sin acentos, comillas rectas y espacios simples; con la posición original de cada letra. */
function normalizar(texto: string): { t: string; pos: number[] } {
  let t = "";
  const pos: number[] = [];
  let espacio = false;
  for (let i = 0; i < texto.length; i++) {
    let c = texto[i];
    if (/\s/.test(c)) {
      if (espacio || t.length === 0) continue;
      espacio = true;
      t += " ";
      pos.push(i);
      continue;
    }
    espacio = false;
    c = c
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[“”«»„]/g, '"')
      .replace(/[‘’‚`´]/g, "'")
      .replace(/[–—]/g, "-");
    for (const x of c) {
      t += x;
      pos.push(i);
    }
  }
  return { t, pos };
}

/**
 * Dónde está un fragmento dentro del texto del alumno (posiciones de carácter, fin exclusivo).
 * No distingue mayúsculas, acentos, comillas ni espacios repetidos. Busca primero desde `desde`
 * y luego desde el inicio. Sin coincidencia, undefined.
 */
export function ubicarFragmento(texto: string, fragmento: string, desde = 0): { inicio: number; fin: number } | undefined {
  const f = normalizar(fragmento.trim().replace(/^["'“”«»]+|["'“”«»]+$/g, "")).t.trim();
  if (!f) return undefined;
  const { t, pos } = normalizar(texto);
  const inicioBusqueda = pos.findIndex((p) => p >= desde);
  let k = inicioBusqueda >= 0 ? t.indexOf(f, inicioBusqueda) : -1;
  if (k < 0) k = t.indexOf(f);
  if (k < 0) return undefined;
  return { inicio: pos[k], fin: pos[k + f.length - 1] + 1 };
}

/**
 * Marcas del texto a partir de lo que devolvió la IA: los errores (sin repetir ni encimarse,
 * en orden de lectura) y un tramo por criterio del reactivo (null si no se encontró).
 */
export function marcasDeTexto(
  texto: string,
  errores: { fragmento: string; comentario: string }[],
  fragmentosElementos: string[],
  nElementos: number,
): NonNullable<ResultadoReactivo["marcasTexto"]> {
  const tramos: TramoTexto[] = [];
  let desde = 0;
  for (const e of errores) {
    const comentario = e.comentario.trim().slice(0, LARGO_COMENTARIO);
    if (!comentario) continue;
    const u = ubicarFragmento(texto, e.fragmento, desde);
    if (!u) continue;
    if (tramos.some((x) => u.inicio < x.fin && x.inicio < u.fin)) continue;
    tramos.push({ ...u, comentario });
    desde = u.fin;
    if (tramos.length >= MAX_ERRORES_TEXTO) break;
  }
  tramos.sort((a, b) => a.inicio - b.inicio);
  const elementos = Array.from({ length: nElementos }, (_, j) => {
    const f = fragmentosElementos[j]?.trim();
    return (f && ubicarFragmento(texto, f)) || null;
  });
  return { errores: tramos, elementos };
}

/** Una anotación sobre el texto: un error subrayado o un elemento de la rúbrica con sus puntos. */
export interface AnotacionTexto {
  numeral: string;
  nombre: string;
  ok: boolean;
  error: boolean;
  puntos?: { obtenidos: number; total: number };
  /** Dónde va en el texto (el numeral se pone al final del tramo). */
  tramo?: { inicio: number; fin: number };
}

/**
 * Anotaciones numeradas del reactivo (25.1, 25.2…): los errores subrayados y los elementos de la
 * rúbrica (con sus puntos) que se ubicaron en el texto, en orden de lectura; al final, los
 * elementos que no tienen un lugar en el texto.
 */
export function anotacionesTexto(
  actividad: Pick<Actividad, "criterios">,
  r: Pick<Reactivo, "numero" | "puntos" | "pasos">,
  res: Pick<ResultadoReactivo, "pasos" | "criterios" | "marcasTexto">,
): AnotacionTexto[] {
  const errores = (res.marcasTexto?.errores ?? []).slice().sort((a, b) => a.inicio - b.inicio);
  const elementos = puntosPorElemento(actividad, r, res);
  const lista: Omit<AnotacionTexto, "numeral">[] = [
    ...errores.map((e) => ({ nombre: e.comentario, ok: false, error: true, tramo: { inicio: e.inicio, fin: e.fin } })),
    ...elementos.map((el, j) => {
      const t = res.marcasTexto?.elementos?.[j];
      return { nombre: el.nombre, ok: el.obtenidos >= el.total, error: false, puntos: { obtenidos: el.obtenidos, total: el.total }, ...(t ? { tramo: { inicio: t.inicio, fin: t.fin } } : {}) };
    }),
  ];
  // En orden de lectura: el numeral crece conforme se lee el texto; los que no se ubicaron, al final.
  const enTexto = lista.filter((a) => a.tramo).sort((a, b) => a.tramo!.inicio - b.tramo!.inicio || a.tramo!.fin - b.tramo!.fin);
  return [...enTexto, ...lista.filter((a) => !a.tramo)].map((a, k) => ({ ...a, numeral: `${r.numero}.${k + 1}` }));
}

/** Cuántos criterios califican el reactivo (para alinear los fragmentos que da la IA). */
export function nCriteriosTexto(actividad: Pick<Actividad, "criterios" | "reactivos">, r: Pick<Reactivo, "numero" | "pasos">) {
  return r.pasos?.length ? 0 : criteriosDelReactivo(actividad, r.numero).length;
}

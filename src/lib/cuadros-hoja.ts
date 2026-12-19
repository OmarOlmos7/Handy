// Alto (px CSS) de los cuadros de escritura de la hoja impresa según los renglones del reactivo.
// "lineas" es lo que cambia la IA cuando el profesor pide cuadros más grandes o más chicos; el
// tope es casi una hoja carta completa, para que un cambio grande sí se note.
import type { Reactivo } from "./tipos";

/** Renglones máximos que acepta un reactivo (abierto o desarrollo). */
export const LINEAS_MAX = 45;

/** Respuesta abierta: 32 px por renglón, de 4 a 24 renglones. */
export function altoAbierto(r: Pick<Reactivo, "lineas">) {
  return Math.min(24, Math.max(4, r.lineas || 5)) * 32 + 16;
}

/** Problema de desarrollo: 17 px por renglón, de 210 px a 800 px (casi una página). */
export function altoDesarrollo(r: Pick<Reactivo, "lineas">) {
  return Math.min(800, Math.max(210, (r.lineas || 12) * 17 + 36));
}

/** Zona útil de una hoja carta en px CSS (1056 de alto menos el margen de impresión de 12 mm arriba y abajo). */
const ALTO_UTIL = 966;
/** Encabezado de la primera hoja (logo, datos del alumno, instrucciones y QR), aproximado. */
const ALTO_ENCABEZADO = 300;

/** Alto aproximado de un texto a renglones de ~90 caracteres y 22 px. */
function altoTexto(texto: string | undefined) {
  return Math.ceil(Math.max(1, (texto ?? "").length) / 90) * 22;
}

/**
 * Páginas tamaño carta que ocupará la hoja de la actividad, calculadas por código a partir de sus
 * reactivos: enunciado, opciones o columnas, dibujos y espacio para responder. Sustituye al campo
 * "Páginas aproximadas" del alta; la vista por páginas (HojaPaginada) hace los saltos reales.
 */
export function paginasEstimadas(
  reactivos: Pick<Reactivo, "tipo" | "enunciado" | "lineas" | "opciones" | "columnaA" | "columnaB" | "ilustracion" | "ubicacionIlustracion">[],
  instrucciones: string[] = [],
): number {
  let total = ALTO_ENCABEZADO + instrucciones.reduce((s, t) => s + altoTexto(t), 0);
  for (const r of reactivos) {
    let alto = 24 + altoTexto(r.enunciado);
    if (r.opciones?.length) alto += r.opciones.length * 26;
    if (r.columnaA?.length || r.columnaB?.length) alto += Math.max(r.columnaA?.length ?? 0, r.columnaB?.length ?? 0) * 28;
    if (r.tipo === "desarrollo") alto += altoDesarrollo(r);
    else if (r.tipo === "abierto") alto += altoAbierto(r);
    else if (r.tipo === "carga_archivo") alto += 64;
    else if (!r.opciones?.length && !r.columnaA?.length) alto += 40;
    // Dibujo abajo del enunciado: más grande; a la derecha casi no agrega alto salvo en textos cortos.
    if (r.ilustracion) alto = r.ubicacionIlustracion === "abajo" ? alto + 260 : Math.max(alto, 200);
    total += alto;
  }
  return Math.max(1, Math.min(10, Math.ceil(total / ALTO_UTIL)));
}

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

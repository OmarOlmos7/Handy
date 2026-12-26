// Imágenes de reactivos: dibujos en SVG (IA) o fotos que subió el profesor (Creación manual).
import type { ImagenReactivo } from "./tipos";

const PREFIJO_ARCHIVO = "/api/archivos/";

/** Lo que recibe el alumno de una imagen: la dirección del archivo o, si no hay, el SVG. */
export function valorImagen(im: Pick<ImagenReactivo, "svg" | "archivo">): string {
  return im.archivo ? `${PREFIJO_ARCHIVO}${im.archivo}` : im.svg;
}

/** Dirección para <img>: la del archivo tal cual o el SVG como data URL. */
export function srcImagen(valor: string): string {
  return valor.startsWith(PREFIJO_ARCHIVO) ? valor : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(valor)}`;
}

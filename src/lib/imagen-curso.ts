// Imagen ilustrativa de la tarjeta del curso: el profesor la sube desde el engrane y se muestra
// entre el título y la fila de íconos, teñida con el degradado del color del curso.
import "server-only";
import sharp from "sharp";
import { esImagen } from "./firma-archivo";

/** Peso máximo de la imagen que sube el profesor. */
export const MAX_BYTES_IMAGEN_CURSO = 8 * 1024 * 1024;
/** Medidas del WebP guardado (2:1): franja ancha, suficiente para la tarjeta en pantallas densas. */
export const ANCHO_IMAGEN_CURSO = 960;
export const ALTO_IMAGEN_CURSO = 480;

export function rutaImagenCurso(grupoId: string) {
  return `grupos/${grupoId}/imagen.webp`;
}

export function carpetaCurso(grupoId: string) {
  return `grupos/${grupoId}`;
}

/** Recorta la imagen subida a la franja de la tarjeta (al centro) y la guarda como WebP. Falla si no es imagen. */
export async function normalizarImagenCurso(datos: Buffer): Promise<Buffer> {
  if (!esImagen(datos)) throw new Error("No es una imagen PNG, JPG, WebP o GIF");
  const meta = await sharp(datos, { limitInputPixels: 80_000_000 }).metadata();
  if (!meta.width || !meta.height) throw new Error("Imagen sin medidas");
  return sharp(datos, { animated: false, limitInputPixels: 80_000_000 })
    .rotate()
    .resize({ width: ANCHO_IMAGEN_CURSO, height: ALTO_IMAGEN_CURSO, fit: "cover", position: "attention", withoutEnlargement: false })
    .webp({ quality: 80 })
    .toBuffer();
}

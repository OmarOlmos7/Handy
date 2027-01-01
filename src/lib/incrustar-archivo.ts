// Imágenes guardadas incrustadas en la página (data URL). La usa la impresión en PDF: el navegador del
// servidor que imprime no tiene la sesión del alumno, así que /api/archivos no le daría los recortes.
import "server-only";
import { leerArchivo } from "./almacen";
import { MIME, extension } from "./contenido";
import { urlArchivo } from "./plataforma";

export function dataUrlArchivo(ruta: string): string {
  try {
    const tipo = MIME[extension(ruta)] ?? "application/octet-stream";
    if (!tipo.startsWith("image/")) return urlArchivo(ruta);
    return `data:${tipo};base64,${leerArchivo(ruta).toString("base64")}`;
  } catch {
    return urlArchivo(ruta);
  }
}

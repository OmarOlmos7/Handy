import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { MAX_VIDEO_MB } from "@/lib/juegos";
import { juegoDelProfesor, rutaArchivoJuego } from "@/lib/juegos-servidor";
import { profesorActual } from "@/lib/sesion";

const MAX_IMAGEN = 10 * 1024 * 1024;
// Formatos de video que reproducen los navegadores. El .mov de iPhone (H.264) se guarda como mp4.
const VIDEOS: Record<string, "mp4" | "webm"> = { "video/mp4": "mp4", "video/quicktime": "mp4", "video/webm": "webm" };

// POST /api/juegos/<código>/archivo → sube una imagen o un video corto para ilustrar una pregunta.
// Las imágenes se guardan como WebP de hasta 1600 px; el video, tal cual (hasta 40 MB).
export async function POST(req: Request, ctx: RouteContext<"/api/juegos/[codigo]/archivo">) {
  const { codigo } = await ctx.params;
  const profesor = await profesorActual();
  if (!profesor) return Response.json({ error: "Sin sesión" }, { status: 401 });
  if (!juegoDelProfesor(codigo, profesor.id)) return Response.json({ error: "No encontrado" }, { status: 404 });
  const form = await req.formData().catch(() => undefined);
  const archivo = form?.get("archivo");
  if (!(archivo instanceof File) || !archivo.size) return Response.json({ error: "Archivo no válido." }, { status: 400 });
  const base = randomUUID().slice(0, 12);
  let nombre: string;
  let datos: Buffer;
  const video = VIDEOS[archivo.type];
  if (video) {
    if (archivo.size > MAX_VIDEO_MB * 1024 * 1024) return Response.json({ error: `El video pesa más de ${MAX_VIDEO_MB} MB. Recórtalo o grábalo más corto.` }, { status: 400 });
    nombre = `${base}.${video}`;
    datos = Buffer.from(await archivo.arrayBuffer());
  } else if (archivo.type.startsWith("image/")) {
    if (archivo.size > MAX_IMAGEN) return Response.json({ error: "La imagen pesa más de 10 MB." }, { status: 400 });
    try {
      datos = await sharp(Buffer.from(await archivo.arrayBuffer()), { animated: false, limitInputPixels: 80_000_000 })
        .rotate()
        .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
    } catch {
      return Response.json({ error: "No se pudo leer la imagen." }, { status: 400 });
    }
    nombre = `${base}.webp`;
  } else return Response.json({ error: "Sube una imagen (JPG, PNG, WebP) o un video MP4, MOV o WebM." }, { status: 400 });
  const destino = rutaArchivoJuego(codigo, nombre)!;
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, datos);
  return Response.json({ nombre });
}

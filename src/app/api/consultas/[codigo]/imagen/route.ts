import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { consultaDelProfesor, rutaImagen } from "@/lib/consultas-servidor";
import { profesorActual } from "@/lib/sesion";

const MAX_BYTES = 10 * 1024 * 1024;

// POST /api/consultas/<código>/imagen → sube la imagen de una pregunta. Se guarda como WebP de
// hasta 1600 px para que cargue rápido en los teléfonos del salón.
export async function POST(req: Request, ctx: RouteContext<"/api/consultas/[codigo]/imagen">) {
  const { codigo } = await ctx.params;
  const profesor = await profesorActual();
  if (!profesor) return Response.json({ error: "Sin sesión" }, { status: 401 });
  if (!consultaDelProfesor(codigo, profesor.id)) return Response.json({ error: "No encontrada" }, { status: 404 });
  const form = await req.formData().catch(() => undefined);
  const archivo = form?.get("imagen");
  if (!(archivo instanceof File) || !archivo.size || archivo.size > MAX_BYTES) return Response.json({ error: "imagen" }, { status: 400 });
  let datos: Buffer;
  try {
    datos = await sharp(Buffer.from(await archivo.arrayBuffer()), { animated: false, limitInputPixels: 80_000_000 })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return Response.json({ error: "imagen" }, { status: 400 });
  }
  const nombre = `${randomUUID().slice(0, 12)}.webp`;
  const destino = rutaImagen(codigo, nombre)!;
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, datos);
  return Response.json({ nombre });
}

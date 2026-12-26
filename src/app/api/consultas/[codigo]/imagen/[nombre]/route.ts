import fs from "node:fs";
import { connection } from "next/server";
import { rutaImagen } from "@/lib/consultas-servidor";

// GET /api/consultas/<código>/imagen/<archivo> → imagen de una pregunta. Es pública como la
// consulta misma: la ven en su teléfono los alumnos que entraron con el QR.
export async function GET(_req: Request, ctx: RouteContext<"/api/consultas/[codigo]/imagen/[nombre]">) {
  await connection();
  const { codigo, nombre } = await ctx.params;
  let ruta: string | undefined;
  try {
    ruta = rutaImagen(codigo, nombre);
  } catch {
    ruta = undefined;
  }
  if (!ruta || !fs.existsSync(ruta)) return new Response("No encontrada", { status: 404 });
  return new Response(new Uint8Array(fs.readFileSync(ruta)), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=86400, immutable" } });
}

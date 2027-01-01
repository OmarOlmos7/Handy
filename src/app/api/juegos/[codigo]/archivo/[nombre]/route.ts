import fs from "node:fs";
import { connection } from "next/server";
import { rutaArchivoJuego } from "@/lib/juegos-servidor";

const TIPOS: Record<string, string> = { webp: "image/webp", mp4: "video/mp4", webm: "video/webm" };

// GET /api/juegos/<código>/archivo/<nombre> → imagen o video de una pregunta. Es público como el
// juego mismo (lo ven los alumnos que entraron con el QR). Atiende rangos para que el video se
// pueda adelantar y reproducir en Safari.
export async function GET(req: Request, ctx: RouteContext<"/api/juegos/[codigo]/archivo/[nombre]">) {
  await connection();
  const { codigo, nombre } = await ctx.params;
  let ruta: string | undefined;
  try {
    ruta = rutaArchivoJuego(codigo, nombre);
  } catch {
    ruta = undefined;
  }
  if (!ruta || !fs.existsSync(ruta)) return new Response("No encontrado", { status: 404 });
  const tipo = TIPOS[nombre.split(".").pop()!.toLowerCase()] ?? "application/octet-stream";
  const total = fs.statSync(ruta).size;
  const cabeceras = { "Content-Type": tipo, "Cache-Control": "public, max-age=86400, immutable", "Accept-Ranges": "bytes" };
  const rango = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (rango && (rango[1] || rango[2])) {
    const inicio = rango[1] ? Number(rango[1]) : Math.max(0, total - Number(rango[2]));
    const fin = rango[1] && rango[2] ? Math.min(Number(rango[2]), total - 1) : total - 1;
    if (inicio >= total || inicio > fin) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
    const fd = fs.openSync(ruta, "r");
    const trozo = Buffer.alloc(fin - inicio + 1);
    fs.readSync(fd, trozo, 0, trozo.length, inicio);
    fs.closeSync(fd);
    return new Response(new Uint8Array(trozo), { status: 206, headers: { ...cabeceras, "Content-Range": `bytes ${inicio}-${fin}/${total}`, "Content-Length": String(trozo.length) } });
  }
  return new Response(new Uint8Array(fs.readFileSync(ruta)), { headers: { ...cabeceras, "Content-Length": String(total) } });
}

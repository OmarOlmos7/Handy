import { limpiarPreguntas, MAX_TITULO_JUEGO } from "@/lib/juegos";
import { limpiarArchivosJuego, modificarJuego } from "@/lib/juegos-servidor";
import { profesorActual } from "@/lib/sesion";

// PUT /api/juegos/<código> → guarda título, preguntas y reglas de puntos (autoguardado del editor).
export async function PUT(req: Request, ctx: RouteContext<"/api/juegos/[codigo]">) {
  const { codigo } = await ctx.params;
  const profesor = await profesorActual();
  if (!profesor) return Response.json({ error: "Sin sesión" }, { status: 401 });
  const cuerpo = (await req.json().catch(() => undefined)) as { titulo?: unknown; preguntas?: unknown; reparto?: unknown; racha?: unknown } | undefined;
  if (!cuerpo) return Response.json({ error: "Datos no válidos" }, { status: 400 });
  const guardado = modificarJuego(codigo, profesor.id, (j) => {
    // Con el juego en marcha no se cambian las preguntas (cambiarían los puntos ya dados).
    if (j.enVivo && j.enVivo.fase !== "sala" && cuerpo.preguntas !== undefined) return undefined;
    if (typeof cuerpo.titulo === "string") j.titulo = cuerpo.titulo.replace(/\s+/g, " ").trim().slice(0, MAX_TITULO_JUEGO);
    if (cuerpo.preguntas !== undefined) j.preguntas = limpiarPreguntas(cuerpo.preguntas);
    if (cuerpo.reparto === "bolsa" || cuerpo.reparto === "campana") j.reparto = cuerpo.reparto;
    if (typeof cuerpo.racha === "boolean") j.racha = cuerpo.racha;
    j.actualizado = new Date().toISOString();
    return j;
  });
  if (guardado === undefined) return Response.json({ error: "No se puede guardar con el juego en marcha" }, { status: 409 });
  limpiarArchivosJuego(guardado);
  return Response.json({ ok: true, actualizado: guardado.actualizado });
}

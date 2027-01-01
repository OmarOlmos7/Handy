import { limpiarDiapositivas, MAX_TITULO } from "@/lib/consultas";
import { limpiarImagenes, modificarConsulta } from "@/lib/consultas-servidor";
import { profesorActual } from "@/lib/sesion";

// PUT /api/consultas/<código> → guarda el título y las preguntas que edita el profesor (autoguardado).
export async function PUT(req: Request, ctx: RouteContext<"/api/consultas/[codigo]">) {
  const { codigo } = await ctx.params;
  const profesor = await profesorActual();
  if (!profesor) return Response.json({ error: "Sin sesión" }, { status: 401 });
  const cuerpo = (await req.json().catch(() => undefined)) as { titulo?: unknown; diapositivas?: unknown } | undefined;
  if (!cuerpo) return Response.json({ error: "Datos no válidos" }, { status: 400 });
  const guardada = modificarConsulta(codigo, profesor.id, (c) => {
    if (typeof cuerpo.titulo === "string") c.titulo = cuerpo.titulo.replace(/\s+/g, " ").trim().slice(0, MAX_TITULO);
    if (cuerpo.diapositivas !== undefined) {
      c.diapositivas = limpiarDiapositivas(cuerpo.diapositivas);
      // Si se borraron preguntas mientras está en vivo, la actual no se sale de la lista.
      if (c.enVivo) c.enVivo.indice = Math.min(c.enVivo.indice, Math.max(0, c.diapositivas.length - 1));
    }
    c.actualizada = new Date().toISOString();
    return c;
  });
  if (!guardada) return Response.json({ error: "No encontrada" }, { status: 404 });
  limpiarImagenes(guardada);
  return Response.json({ ok: true, actualizada: guardada.actualizada });
}

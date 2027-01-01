import { consultaDelProfesor, modificarConsulta, modificarRespuestas } from "@/lib/consultas-servidor";
import { profesorActual } from "@/lib/sesion";

type Accion = "iniciar" | "ir" | "abrir" | "cerrar" | "mostrar" | "ocultar" | "reiniciar" | "terminar";

// POST /api/consultas/<código>/control → el profesor maneja la consulta en vivo: iniciarla, cambiar
// de pregunta, abrir/cerrar respuestas, mostrar/ocultar resultados, borrar respuestas o terminar.
export async function POST(req: Request, ctx: RouteContext<"/api/consultas/[codigo]/control">) {
  const { codigo } = await ctx.params;
  const profesor = await profesorActual();
  if (!profesor) return Response.json({ error: "Sin sesión" }, { status: 401 });
  const cuerpo = (await req.json().catch(() => ({}))) as { accion?: Accion; indice?: unknown; diapositivaId?: unknown };
  const c0 = consultaDelProfesor(codigo, profesor.id);
  if (!c0) return Response.json({ error: "No encontrada" }, { status: 404 });
  if (!c0.diapositivas.length) return Response.json({ error: "Sin preguntas" }, { status: 400 });

  if (cuerpo.accion === "reiniciar") {
    const id = typeof cuerpo.diapositivaId === "string" ? cuerpo.diapositivaId : c0.diapositivas[c0.enVivo?.indice ?? 0]?.id;
    modificarRespuestas(c0.id, (lista) => lista.filter((r) => r.diapositivaId !== id));
    return Response.json({ ok: true, enVivo: c0.enVivo ?? null });
  }

  const ultimo = c0.diapositivas.length - 1;
  const enVivo = modificarConsulta(codigo, profesor.id, (c) => {
    const ahora = new Date().toISOString();
    const indice = typeof cuerpo.indice === "number" && Number.isInteger(cuerpo.indice) ? Math.min(Math.max(0, cuerpo.indice), ultimo) : undefined;
    switch (cuerpo.accion) {
      case "iniciar":
        // Si ya estaba en vivo sigue donde iba; si no, empieza (o en la pregunta pedida).
        c.enVivo = c.enVivo
          ? { ...c.enVivo, indice: indice ?? Math.min(c.enVivo.indice, ultimo) }
          : { indice: indice ?? 0, abierta: true, resultados: true, iniciada: ahora };
        break;
      case "ir":
        if (c.enVivo && indice !== undefined) c.enVivo = { ...c.enVivo, indice, abierta: true };
        break;
      case "abrir":
      case "cerrar":
        if (c.enVivo) c.enVivo.abierta = cuerpo.accion === "abrir";
        break;
      case "mostrar":
      case "ocultar":
        if (c.enVivo) c.enVivo.resultados = cuerpo.accion === "mostrar";
        break;
      case "terminar":
        delete c.enVivo;
        break;
    }
    return c.enVivo ?? null;
  });
  return Response.json({ ok: true, enVivo });
}

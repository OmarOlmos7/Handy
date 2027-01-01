import { registrarRespuesta, validarRespuesta } from "@/lib/consultas";
import { leerConsulta, modificarRespuestas } from "@/lib/consultas-servidor";

// POST /api/consultas/<código>/responder → guarda la respuesta de un alumno a la pregunta que se
// está proyectando. Es anónimo: el teléfono manda un identificador al azar, nunca su nombre.
// Si vuelve a contestar la misma pregunta, su respuesta se reemplaza.
export async function POST(req: Request, ctx: RouteContext<"/api/consultas/[codigo]/responder">) {
  const { codigo } = await ctx.params;
  const cuerpo = (await req.json().catch(() => undefined)) as { participante?: unknown; diapositivaId?: unknown; valor?: unknown } | undefined;
  const participante = typeof cuerpo?.participante === "string" && /^[a-z0-9-]{8,64}$/i.test(cuerpo.participante) ? cuerpo.participante : "";
  if (!cuerpo || !participante) return Response.json({ error: "datos" }, { status: 400 });
  const c = leerConsulta(codigo);
  if (!c) return Response.json({ error: "no_encontrada" }, { status: 404 });
  const d = c.enVivo ? c.diapositivas[c.enVivo.indice] : undefined;
  // Solo se contesta la pregunta que está en pantalla y mientras recibe respuestas.
  if (!c.enVivo || !d || d.id !== cuerpo.diapositivaId) return Response.json({ error: "otra_pregunta" }, { status: 409 });
  if (!c.enVivo.abierta) return Response.json({ error: "cerrada" }, { status: 409 });
  const valor = validarRespuesta(d, cuerpo.valor);
  if (valor === undefined) return Response.json({ error: "respuesta" }, { status: 400 });
  modificarRespuestas(c.id, (lista) => registrarRespuesta(lista, { diapositivaId: d.id, participante, valor, en: new Date().toISOString() }));
  return Response.json({ ok: true });
}

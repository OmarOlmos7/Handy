import { GRACIA_MS, registrarRespuestaJuego } from "@/lib/juegos";
import { leerJuego, leerJugadores, modificarRespuestasJuego } from "@/lib/juegos-servidor";

// POST /api/juegos/<código>/responder → respuesta del alumno a la pregunta en pantalla. El tiempo
// se mide en el servidor desde que se abrió la pregunta; solo cuenta la primera respuesta.
export async function POST(req: Request, ctx: RouteContext<"/api/juegos/[codigo]/responder">) {
  const llegada = Date.now();
  const { codigo } = await ctx.params;
  const cuerpo = (await req.json().catch(() => undefined)) as { jugador?: unknown; preguntaId?: unknown; opcion?: unknown } | undefined;
  const id = typeof cuerpo?.jugador === "string" ? cuerpo.jugador : "";
  const j = leerJuego(codigo);
  if (!j) return Response.json({ error: "no_encontrado" }, { status: 404 });
  if (!leerJugadores(j.id).some((x) => x.id === id)) return Response.json({ error: "sin_unirse" }, { status: 403 });
  const ev = j.enVivo;
  const p = ev ? j.preguntas[ev.indice] : undefined;
  if (!ev || ev.fase !== "pregunta" || !p || p.id !== cuerpo?.preguntaId || !ev.abiertaEn) return Response.json({ error: "cerrada" }, { status: 409 });
  const ms = llegada - Date.parse(ev.abiertaEn);
  if (ms > p.segundos * 1000 + GRACIA_MS) return Response.json({ error: "tiempo" }, { status: 409 });
  const opcion = cuerpo?.opcion;
  if (typeof opcion !== "number" || !Number.isInteger(opcion) || opcion < 0 || opcion >= p.opciones.length || !p.opciones[opcion].trim()) return Response.json({ error: "respuesta" }, { status: 400 });
  modificarRespuestasJuego(j.id, (lista) => registrarRespuestaJuego(lista, { preguntaId: p.id, jugador: id, opcion, ms: Math.max(0, ms), en: new Date(llegada).toISOString() }));
  return Response.json({ ok: true });
}

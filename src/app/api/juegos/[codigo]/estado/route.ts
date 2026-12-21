import { connection } from "next/server";
import { vistaJugador } from "@/lib/juegos";
import { leerJuego, leerJugadores, leerRespuestasJuego } from "@/lib/juegos-servidor";

// GET /api/juegos/<código>/estado?j=<jugador> → lo que ve el teléfono: la pregunta (sin la correcta
// mientras está abierta), si ya contestó, lo que ganó y su lugar. Sin datos de los demás.
export async function GET(req: Request, ctx: RouteContext<"/api/juegos/[codigo]/estado">) {
  await connection();
  const { codigo } = await ctx.params;
  const j = leerJuego(codigo);
  if (!j) return Response.json({ error: "No encontrado" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  const jugador = new URL(req.url).searchParams.get("j") ?? "";
  return Response.json(vistaJugador(j, leerJugadores(j.id), leerRespuestasJuego(j.id), jugador), { headers: { "Cache-Control": "no-store" } });
}

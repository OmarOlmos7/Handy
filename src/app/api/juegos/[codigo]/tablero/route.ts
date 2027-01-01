import { connection } from "next/server";
import { insigniasJuego, marcador, msRestantes, puntuarPregunta } from "@/lib/juegos";
import { juegoDelProfesor, leerJugadores, leerRespuestasJuego } from "@/lib/juegos-servidor";
import { profesorActual } from "@/lib/sesion";

// GET /api/juegos/<código>/tablero → lo que proyecta el profesor: fase, jugadores, quién ya contestó,
// resultados de la pregunta, marcador con la carrera e insignias al final. Se consulta cada segundo.
export async function GET(_req: Request, ctx: RouteContext<"/api/juegos/[codigo]/tablero">) {
  await connection();
  const { codigo } = await ctx.params;
  const profesor = await profesorActual();
  if (!profesor) return Response.json({ error: "Sin sesión" }, { status: 401 });
  const j = juegoDelProfesor(codigo, profesor.id);
  if (!j) return Response.json({ error: "No encontrado" }, { status: 404 });
  const jugadores = leerJugadores(j.id);
  const respuestas = leerRespuestasJuego(j.id);
  const ev = j.enVivo ?? null;
  const p = ev ? j.preguntas[ev.indice] : undefined;
  const fase = ev?.fase;
  const hechas = fase === "final" ? j.preguntas.length : fase === "respuesta" || fase === "carrera" ? (ev?.indice ?? 0) + 1 : (ev?.indice ?? 0);
  const filas = marcador(j, jugadores, respuestas, hechas);
  return Response.json(
    {
      enVivo: ev,
      jugadores: jugadores.map((x) => ({ id: x.id, alias: x.alias })),
      contestaron: p ? respuestas.filter((r) => r.preguntaId === p.id).length : 0,
      msRestantes: p && fase === "pregunta" ? msRestantes(p, ev?.abiertaEn) : 0,
      resultado: p && (fase === "respuesta" || fase === "carrera") ? puntuarPregunta(p, respuestas, j.reparto) : null,
      marcador: filas,
      insignias: fase === "final" ? insigniasJuego(filas, j.preguntas.length) : [],
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

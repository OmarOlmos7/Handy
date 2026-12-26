import { preguntasJugables, type EnVivoJuego } from "@/lib/juegos";
import { juegoDelProfesor, modificarJuego, modificarJugadores, modificarRespuestasJuego, reiniciarPartida } from "@/lib/juegos-servidor";
import { profesorActual } from "@/lib/sesion";

type Accion = "sala" | "empezar" | "revelar" | "carrera" | "siguiente" | "final" | "terminar" | "expulsar" | "nueva";

// POST /api/juegos/<código>/control → el profesor maneja el partido: abrir la sala, empezar, ver la
// respuesta, ver la carrera, siguiente pregunta, podio final, sacar a un jugador o terminar.
export async function POST(req: Request, ctx: RouteContext<"/api/juegos/[codigo]/control">) {
  const { codigo } = await ctx.params;
  const profesor = await profesorActual();
  if (!profesor) return Response.json({ error: "Sin sesión" }, { status: 401 });
  const cuerpo = (await req.json().catch(() => ({}))) as { accion?: Accion; jugador?: unknown };
  const j0 = juegoDelProfesor(codigo, profesor.id);
  if (!j0) return Response.json({ error: "No encontrado" }, { status: 404 });
  if (!j0.preguntas.length || preguntasJugables(j0.preguntas).length !== j0.preguntas.length) return Response.json({ error: "Completa todas las preguntas antes de jugar." }, { status: 400 });

  if (cuerpo.accion === "expulsar" && typeof cuerpo.jugador === "string") {
    const id = cuerpo.jugador;
    modificarJugadores(j0.id, (l) => l.filter((x) => x.id !== id));
    modificarRespuestasJuego(j0.id, (l) => l.filter((x) => x.jugador !== id));
    return Response.json({ ok: true, enVivo: j0.enVivo ?? null });
  }
  if (cuerpo.accion === "nueva") reiniciarPartida(j0.id);

  const ultimo = j0.preguntas.length - 1;
  const enVivo = modificarJuego(codigo, profesor.id, (j) => {
    const ahora = new Date().toISOString();
    const ev = j.enVivo;
    const pregunta = (indice: number): EnVivoJuego => ({ fase: "pregunta", indice, abiertaEn: ahora, iniciado: ev?.iniciado ?? ahora });
    switch (cuerpo.accion) {
      case "sala":
        // Abrir el presentador: si ya había partido sigue donde iba.
        j.enVivo = ev ?? { fase: "sala", indice: 0, iniciado: ahora };
        break;
      case "nueva":
        j.enVivo = { fase: "sala", indice: 0, iniciado: ahora };
        break;
      case "empezar":
        if (ev?.fase === "sala") j.enVivo = pregunta(0);
        break;
      case "revelar":
        if (ev?.fase === "pregunta") j.enVivo = { ...ev, fase: "respuesta" };
        break;
      case "carrera":
        if (ev?.fase === "respuesta") j.enVivo = { ...ev, fase: "carrera" };
        break;
      case "siguiente":
        if (ev && (ev.fase === "respuesta" || ev.fase === "carrera")) j.enVivo = ev.indice >= ultimo ? { ...ev, fase: "final" } : pregunta(ev.indice + 1);
        break;
      case "final":
        if (ev && ev.fase !== "sala") j.enVivo = { ...ev, fase: "final" };
        break;
      case "terminar":
        delete j.enVivo;
        break;
    }
    return j.enVivo ?? null;
  });
  return Response.json({ ok: true, enVivo });
}

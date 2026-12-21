import { aliasLibre, limpiarAlias, MAX_JUGADORES } from "@/lib/juegos";
import { leerJuego, leerJugadores, modificarJugadores } from "@/lib/juegos-servidor";

// POST /api/juegos/<código>/unirse → el alumno entra con un apodo. No pide cuenta ni datos: el
// teléfono manda un identificador al azar. Si ya estaba, puede cambiar su apodo.
export async function POST(req: Request, ctx: RouteContext<"/api/juegos/[codigo]/unirse">) {
  const { codigo } = await ctx.params;
  const cuerpo = (await req.json().catch(() => undefined)) as { jugador?: unknown; alias?: unknown } | undefined;
  const id = typeof cuerpo?.jugador === "string" && /^[a-z0-9-]{8,64}$/i.test(cuerpo.jugador) ? cuerpo.jugador : "";
  if (!id) return Response.json({ error: "datos" }, { status: 400 });
  const alias = limpiarAlias(cuerpo?.alias);
  if (!alias) return Response.json({ error: "Escribe un apodo de 2 a 18 letras, sin groserías." }, { status: 400 });
  const j = leerJuego(codigo);
  if (!j?.enVivo || j.enVivo.fase === "final") return Response.json({ error: "El juego aún no está abierto." }, { status: 409 });
  const actuales = leerJugadores(j.id);
  if (!actuales.some((x) => x.id === id) && actuales.length >= MAX_JUGADORES) return Response.json({ error: "El juego está lleno." }, { status: 409 });
  let final = alias;
  modificarJugadores(j.id, (lista) => {
    final = aliasLibre(alias, lista, id);
    const otros = lista.filter((x) => x.id !== id);
    const previo = lista.find((x) => x.id === id);
    return [...otros, { id, alias: final, unido: previo?.unido ?? new Date().toISOString() }];
  });
  return Response.json({ ok: true, alias: final });
}

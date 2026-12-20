import { connection } from "next/server";
import { participantes, resultadosDe } from "@/lib/consultas";
import { consultaDelProfesor, leerRespuestas } from "@/lib/consultas-servidor";
import { profesorActual } from "@/lib/sesion";

// GET /api/consultas/<código>/resultados?d=<pregunta> → estado en vivo y resultados de una pregunta
// para la pantalla del profesor (se consulta cada segundo y medio mientras presenta).
export async function GET(req: Request, ctx: RouteContext<"/api/consultas/[codigo]/resultados">) {
  await connection();
  const { codigo } = await ctx.params;
  const profesor = await profesorActual();
  if (!profesor) return Response.json({ error: "Sin sesión" }, { status: 401 });
  const c = consultaDelProfesor(codigo, profesor.id);
  if (!c) return Response.json({ error: "No encontrada" }, { status: 404 });
  const respuestas = leerRespuestas(c.id);
  const pedida = new URL(req.url).searchParams.get("d");
  const d = c.diapositivas.find((x) => x.id === pedida) ?? c.diapositivas[c.enVivo?.indice ?? 0];
  // Respuestas por pregunta para las miniaturas.
  const porPregunta: Record<string, number> = {};
  for (const r of respuestas) porPregunta[r.diapositivaId] = (porPregunta[r.diapositivaId] ?? 0) + 1;
  return Response.json(
    {
      enVivo: c.enVivo ?? null,
      participantes: participantes(respuestas),
      porPregunta,
      diapositivaId: d?.id ?? null,
      resultados: d ? resultadosDe(d, respuestas) : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

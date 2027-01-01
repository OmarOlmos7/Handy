import { connection } from "next/server";
import { vistaAlumno } from "@/lib/consultas";
import { leerConsulta } from "@/lib/consultas-servidor";
import { textos } from "@/lib/i18n/servidor";

// GET /api/consultas/<código>/estado → lo que ve el teléfono del alumno: la pregunta que se proyecta
// y si recibe respuestas. Es público (se entra con el QR, sin cuenta) y no incluye resultados.
export async function GET(_req: Request, ctx: RouteContext<"/api/consultas/[codigo]/estado">) {
  await connection();
  const { codigo } = await ctx.params;
  const c = leerConsulta(codigo);
  if (!c) return Response.json({ error: "No encontrada" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  const { t } = await textos();
  return Response.json(vistaAlumno(c, t.consultas.fijas), { headers: { "Cache-Control": "no-store" } });
}

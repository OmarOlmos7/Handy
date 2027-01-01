import { guardarRubrica } from "@/app/acciones";
import { actividadDe, leer } from "@/lib/almacen";
import { esDelProfesor } from "@/lib/cuentas";
import { ErrorIA, mejorarRubrica } from "@/lib/ia";
import { aplicarMejora } from "@/lib/rubrica";
import { profesorActual } from "@/lib/sesion";

export const maxDuration = 300;

// Mejorar la rúbrica con un prompt: { peticion } pide los cambios a la IA y los guarda. La rúbrica
// conserva su estado (confirmada o no); las entregas ya evaluadas conservan su calificación.
export async function POST(req: Request, ctx: RouteContext<"/api/actividades/[id]/rubrica-ia">) {
  const { id } = await ctx.params;
  const profesor = await profesorActual();
  if (!profesor) return Response.json({ error: "Inicia sesión" }, { status: 401 });
  const db = await leer();
  const actividad = actividadDe(db, id);
  if (!actividad || !esDelProfesor(db, id, profesor.id)) return Response.json({ error: "Actividad no encontrada" }, { status: 404 });
  if (!actividad.reactivos.length) return Response.json({ error: "La actividad aún no tiene rúbrica." }, { status: 409 });
  const { peticion = "" } = (await req.json().catch(() => ({}))) as { peticion?: string };
  const texto = String(peticion).trim().slice(0, 2000);
  if (!texto) return Response.json({ error: "Escribe qué quieres mejorar de la rúbrica." }, { status: 400 });
  try {
    const mejora = await mejorarRubrica(actividad, texto, { profesorId: profesor.id, actividadId: id });
    const reactivos = aplicarMejora(actividad.reactivos, mejora.reactivos);
    const { evaluadas } = await guardarRubrica(id, reactivos, !!actividad.rubricaConfirmada, {
      criterios: mejora.criterios,
      recomendaciones: mejora.recomendaciones,
    });
    const guardada = actividadDe(await leer(), id)!;
    return Response.json({
      ok: true,
      evaluadas,
      reactivos: guardada.reactivos,
      criterios: guardada.criterios ?? [],
      recomendaciones: guardada.recomendaciones ?? [],
    });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof ErrorIA ? e.message : "No se pudo mejorar la rúbrica." }, { status: 502 });
  }
}

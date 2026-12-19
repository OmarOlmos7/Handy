import { actividadDe, leer, modificar } from "@/lib/almacen";
import { esDelProfesor } from "@/lib/cuentas";
import { ErrorIA, resolverActividad, resolverVersiones } from "@/lib/ia";
import { imagenesParaIA, recortesParaIA } from "@/lib/imagenes";
import { materialParaIA } from "@/lib/material-ia";
import { profesorActual } from "@/lib/sesion";

export const maxDuration = 300;

// Paso 3, opción "Generar solución con IA": Claude resuelve la actividad (la generada en
// el paso 1 o la que el profesor cargó escaneada) siguiendo sus condiciones, y propone la rúbrica.
export async function POST(req: Request, ctx: RouteContext<"/api/actividades/[id]/resolver">) {
  const { id } = await ctx.params;
  const profesor = await profesorActual();
  if (!profesor) return Response.json({ error: "Inicia sesión" }, { status: 401 });
  const db = await leer();
  const actividad = actividadDe(db, id);
  if (!actividad || !esDelProfesor(db, id, profesor.id)) return Response.json({ error: "Actividad no encontrada" }, { status: 404 });
  if (!actividad.reactivos.length && !actividad.archivos?.length) {
    return Response.json({ error: "Esta actividad no tiene reactivos ni hoja escaneada para resolver." }, { status: 409 });
  }
  const { condiciones = "", instrucciones } = (await req.json().catch(() => ({}))) as { condiciones?: string; instrucciones?: string };
  const criterios = typeof instrucciones === "string" ? instrucciones.trim() : actividad.instrucciones;

  try {
    const imagenes = actividad.origen === "escaneada" && actividad.archivos?.length ? imagenesParaIA(actividad.archivos) : undefined;
    const uso = { profesorId: profesor.id, actividadId: actividad.id };
    // Actividad de contenido: la IA resuelve la tarea con el material que anexó el profesor.
    const material = actividad.contenido ? await materialParaIA(actividad.contenido.anexos) : undefined;
    // Reactivos cargados de un examen: la IA ve los recortes originales de lecturas e imágenes.
    const recortes = actividad.recursosReactivos?.length || actividad.importada ? await recortesParaIA(actividad) : undefined;
    const propuesta = await resolverActividad({ ...actividad, instrucciones: criterios }, { condiciones: String(condiciones).slice(0, 4000), imagenes, material, recortes }, uso);
    // Las demás versiones se resuelven con el mismo método que la A y se verifican.
    const versiones = await resolverVersiones({ ...actividad, reactivos: propuesta.reactivos, condicionesSolucion: String(condiciones).trim() }, uso);
    modificar((d) => {
      const a = actividadDe(d, id)!;
      a.instrucciones = criterios;
      a.condicionesSolucion = String(condiciones).trim();
      a.reactivos = propuesta.reactivos;
      a.versiones = versiones;
      a.criterios = propuesta.criterios;
      a.recomendaciones = propuesta.recomendaciones;
      a.solucionIA = true;
      a.paginasSolucion = propuesta.paginasSolucion;
      a.solucion = undefined;
      a.rubricaConfirmada = false;
    });
    return Response.json({ reactivos: propuesta.reactivos.length });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof ErrorIA ? e.message : "No se pudo generar la solución." }, { status: 502 });
  }
}

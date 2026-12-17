import { actividadDe, leer, modificar } from "@/lib/almacen";
import { claseDeArchivo } from "@/lib/contenido";
import { esDelProfesor } from "@/lib/cuentas";
import { profesorActual } from "@/lib/sesion";
import { ErrorArchivos, guardarArchivosContenido } from "@/lib/subir-contenido";

// Recursos de los reactivos cargados a plataforma: el profesor sube o cambia el audio de un recurso
// (multipart con "recurso" y "audio") o corrige el título y el texto de una lectura (JSON).
export async function POST(req: Request, ctx: RouteContext<"/api/actividades/[id]/recursos">) {
  const { id } = await ctx.params;
  const profesor = await profesorActual();
  if (!profesor) return Response.json({ error: "Inicia sesión" }, { status: 401 });
  const db = await leer();
  const actividad = actividadDe(db, id);
  if (!actividad || !esDelProfesor(db, id, profesor.id)) return Response.json({ error: "Actividad no encontrada" }, { status: 404 });

  if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    const form = await req.formData();
    const recursoId = String(form.get("recurso") ?? "");
    const recurso = actividad.recursosReactivos?.find((r) => r.id === recursoId && r.tipo === "audio");
    if (!recurso) return Response.json({ error: "Recurso no encontrado" }, { status: 404 });
    const archivo = form.get("audio");
    if (!(archivo instanceof File) || !archivo.size) return Response.json({ error: "Elige el audio" }, { status: 400 });
    const clase = claseDeArchivo(archivo.name, archivo.type);
    if (clase !== "audio" && clase !== "video") return Response.json({ error: `${archivo.name} no es un audio ni un video` }, { status: 400 });
    let anexo;
    try {
      // Nombre propio por subida: así el navegador no reproduce el audio anterior de su caché.
      [anexo] = (await guardarArchivosContenido([archivo], `actividades/${id}/recursos`, 1, `audio-${recurso.id}-${Date.now().toString(36)}-`)).anexos;
    } catch (e) {
      if (e instanceof ErrorArchivos) return Response.json({ error: e.clave === "tamano" ? `${archivo.name} es demasiado grande` : `${archivo.name} no se pudo leer` }, { status: 400 });
      throw e;
    }
    modificar((d) => {
      const r = actividadDe(d, id)?.recursosReactivos?.find((x) => x.id === recursoId);
      if (r) Object.assign(r, { archivo: anexo.ruta, nombre: anexo.nombre, clase: anexo.clase });
    });
    return Response.json({ ok: true, nombre: anexo.nombre });
  }

  const { recurso: recursoId, titulo, texto } = (await req.json().catch(() => ({}))) as { recurso?: string; titulo?: string; texto?: string };
  if (!actividad.recursosReactivos?.some((r) => r.id === recursoId)) return Response.json({ error: "Recurso no encontrado" }, { status: 404 });
  modificar((d) => {
    const r = actividadDe(d, id)?.recursosReactivos?.find((x) => x.id === recursoId);
    if (!r) return;
    if (typeof titulo === "string" && titulo.trim()) r.titulo = titulo.trim().slice(0, 160);
    if (typeof texto === "string") r.texto = texto.trim().slice(0, 20_000) || undefined;
  });
  return Response.json({ ok: true });
}

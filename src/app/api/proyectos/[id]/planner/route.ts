import { revalidatePath } from "next/cache";
import { borrarArchivo, borrarCarpeta, leer, modificar } from "@/lib/almacen";
import { MAX_ANEXOS_TAREA, MAX_TAREAS_EQUIPO, carpetaTarea, limpiarTarea, nuevoComentario } from "@/lib/planner";
import { accesoPlanner } from "@/lib/planner-servidor";
import { nuevoIdCorto } from "@/lib/proyectos";
import { ErrorArchivos, guardarArchivosContenido } from "@/lib/subir-contenido";
import type { AnexoContenido } from "@/lib/tipos";

export const maxDuration = 120;

// iEureka planner de un equipo. Acciones (campo "accion" del formulario):
// - guardar: alta o cambio de una actividad, con archivos nuevos, archivos a quitar y ligas (integrantes).
// - borrar: quita una actividad y sus archivos (integrantes).
// - comentar: agrega un comentario al chat de una actividad (integrantes y profesores evaluadores).
// - borrarComentario: quita un comentario propio (el profesor del curso puede quitar cualquiera).
export async function POST(req: Request, ctx: RouteContext<"/api/proyectos/[id]/planner">) {
  const { id } = await ctx.params;
  const form = await req.formData();
  const db = await leer();
  const acceso = await accesoPlanner(db, id, String(form.get("equipo") ?? ""));
  if (!acceso) return Response.json({ error: "No encontrado" }, { status: 404 });
  const { proyecto, equipo, matricula, profesorId } = acceso;
  const accion = String(form.get("accion") ?? "");
  const tareaId = String(form.get("tarea") ?? "");
  const tareas = db.planner ?? [];
  const previa = tareaId ? tareas.find((t) => t.id === tareaId && t.proyectoId === id && t.equipoId === equipo.id) : undefined;
  if (tareaId && !previa) return Response.json({ error: "La actividad ya no existe" }, { status: 404 });
  const ahora = new Date().toISOString();
  const listo = () => {
    revalidatePath("/alumno", "layout");
    revalidatePath(`/profesor/proyectos/${id}`, "layout");
    return Response.json({ ok: true });
  };

  if (accion === "comentar") {
    if (!previa) return Response.json({ error: "Elige la actividad" }, { status: 400 });
    const c = nuevoComentario(matricula ? "alumno" : "profesor", matricula ?? profesorId!, form.get("texto"), ahora);
    if (!c) return Response.json({ error: "vacio" }, { status: 400 });
    modificar((d) => d.planner?.find((t) => t.id === previa.id)?.comentarios.push(c));
    return listo();
  }

  if (accion === "borrarComentario") {
    const comentarioId = String(form.get("comentario") ?? "");
    const c = previa?.comentarios.find((x) => x.id === comentarioId);
    if (!previa || !c) return Response.json({ error: "No encontrado" }, { status: 404 });
    const esAutor = matricula ? c.rol === "alumno" && c.autor === matricula : c.rol === "profesor" && c.autor === profesorId;
    if (!esAutor && profesorId !== proyecto.profesorId) return Response.json({ error: "No autorizado" }, { status: 403 });
    modificar((d) => {
      const t = d.planner?.find((x) => x.id === previa.id);
      if (t) t.comentarios = t.comentarios.filter((x) => x.id !== comentarioId);
    });
    return listo();
  }

  // Dar de alta, cambiar y borrar actividades es solo de los integrantes del equipo.
  if (!matricula) return Response.json({ error: "Solo el equipo edita su plan" }, { status: 403 });

  if (accion === "borrar") {
    if (!previa) return Response.json({ error: "Elige la actividad" }, { status: 400 });
    modificar((d) => {
      d.planner = (d.planner ?? []).filter((t) => t.id !== previa.id);
    });
    borrarCarpeta(carpetaTarea(id, equipo.id, previa.id));
    return listo();
  }

  if (accion !== "guardar") return Response.json({ error: "Acción desconocida" }, { status: 400 });
  let ligas: unknown = [];
  try {
    ligas = JSON.parse(String(form.get("ligas") ?? "[]"));
  } catch {
    ligas = [];
  }
  const r = limpiarTarea(
    {
      nombre: form.get("nombre"),
      descripcion: form.get("descripcion"),
      inicio: form.get("inicio"),
      fin: form.get("fin"),
      responsable: form.get("responsable"),
      avance: form.get("avance"),
      ligas,
    },
    equipo.matriculas,
  );
  if ("error" in r) return Response.json({ error: r.error }, { status: 400 });
  if (!previa && tareas.filter((t) => t.proyectoId === id && t.equipoId === equipo.id).length >= MAX_TAREAS_EQUIPO) {
    return Response.json({ error: "maximo" }, { status: 400 });
  }
  let quitar: string[] = [];
  try {
    const x = JSON.parse(String(form.get("quitar") ?? "[]"));
    quitar = Array.isArray(x) ? x.map(String) : [];
  } catch {
    quitar = [];
  }
  const quedan = (previa?.anexos ?? []).filter((a) => !quitar.includes(a.ruta));
  const archivos = form.getAll("archivos").filter((f): f is File => f instanceof File && f.size > 0);
  if (quedan.length + archivos.length > MAX_ANEXOS_TAREA) return Response.json({ error: "cantidad" }, { status: 400 });
  const nuevaId = previa?.id ?? nuevoIdCorto("t");
  let nuevos: AnexoContenido[] = [];
  if (archivos.length) {
    try {
      const destino = `${carpetaTarea(id, equipo.id, nuevaId)}/${Date.now().toString(36)}`;
      nuevos = (await guardarArchivosContenido(archivos, destino, MAX_ANEXOS_TAREA)).anexos;
    } catch (e) {
      if (e instanceof ErrorArchivos) return Response.json({ error: e.nombre ? `${e.nombre}: ${e.clave}` : e.clave }, { status: 400 });
      throw e;
    }
  }
  modificar((d) => {
    const lista = (d.planner ??= []);
    const t = lista.find((x) => x.id === nuevaId);
    if (t) {
      Object.assign(t, r.datos, { anexos: [...quedan, ...nuevos], actualizadaEn: ahora });
    } else {
      lista.push({ id: nuevaId, proyectoId: id, equipoId: equipo.id, ...r.datos, anexos: nuevos, comentarios: [], creadaPor: matricula, creadaEn: ahora, actualizadaEn: ahora });
    }
  });
  // Los archivos quitados se borran del disco (solo los que eran de esta actividad).
  for (const a of previa?.anexos ?? []) if (quitar.includes(a.ruta)) borrarArchivo(a.ruta);
  return listo();
}

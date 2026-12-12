import { revalidatePath } from "next/cache";
import { borrarCarpeta, guardarArchivo, leer, leerArchivo, modificar } from "@/lib/almacen";
import { MAX_BYTES_IMAGEN_CURSO, normalizarImagenCurso, rutaImagenCurso } from "@/lib/imagen-curso";
import { alumnoActual, profesorActual } from "@/lib/sesion";

/** Curso del profesor con sesión, o undefined. */
async function cursoPropio(id: string) {
  const profesor = await profesorActual();
  if (!profesor) return undefined;
  return (await leer()).grupos.find((g) => g.id === id && g.profesorId === profesor.id);
}

/** Sirve la imagen de la tarjeta del curso a su profesor o a un alumno inscrito en él. */
export async function GET(_req: Request, ctx: RouteContext<"/api/cursos/[id]/imagen">) {
  const { id } = await ctx.params;
  const curso = (await cursoPropio(id)) ?? (await alumnoActual())?.cursos.find((c) => c.grupo.id === id)?.grupo;
  if (!curso?.imagen) return new Response("No encontrado", { status: 404 });
  try {
    return new Response(new Uint8Array(leerArchivo(rutaImagenCurso(id))), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("No encontrado", { status: 404 });
  }
}

/** Sube la imagen de la tarjeta (campo "archivo") o, con accion=quitar, vuelve al degradado solo. */
export async function POST(req: Request, ctx: RouteContext<"/api/cursos/[id]/imagen">) {
  const { id } = await ctx.params;
  if (!(await cursoPropio(id))) return Response.json({ error: "noAutorizado" }, { status: 403 });
  const form = await req.formData();

  if (form.get("accion") === "quitar") {
    modificar((db) => {
      const g = db.grupos.find((x) => x.id === id);
      if (g) delete g.imagen;
    });
    borrarCarpeta(rutaImagenCurso(id));
    revalidatePath("/profesor", "layout");
    return Response.json({ ok: true });
  }

  const archivo = form.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) return Response.json({ error: "falta" }, { status: 400 });
  if (archivo.size > MAX_BYTES_IMAGEN_CURSO) return Response.json({ error: "grande" }, { status: 400 });
  let webp: Buffer;
  try {
    webp = await normalizarImagenCurso(Buffer.from(await archivo.arrayBuffer()));
  } catch {
    return Response.json({ error: "invalida" }, { status: 400 });
  }
  guardarArchivo(rutaImagenCurso(id), webp);
  const version = Date.now().toString(36);
  modificar((db) => {
    const g = db.grupos.find((x) => x.id === id);
    if (g) g.imagen = version;
  });
  revalidatePath("/profesor", "layout");
  return Response.json({ ok: true, version });
}

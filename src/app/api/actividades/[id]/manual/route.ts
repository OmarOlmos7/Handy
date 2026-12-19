import { actividadDe, leer, modificar } from "@/lib/almacen";
import { claseDeArchivo } from "@/lib/contenido";
import { esDelProfesor } from "@/lib/cuentas";
import { profesorActual } from "@/lib/sesion";
import { ErrorArchivos, guardarArchivosContenido } from "@/lib/subir-contenido";
import { carpetaManual, compilarManual, normalizarSecciones } from "@/lib/manual";
import { paginasEstimadas } from "@/lib/cuadros-hoja";
import { leerFormato } from "@/lib/plataforma";
import type { Reactivo } from "@/lib/tipos";

// "Creación manual": el editor sube archivos (imagen, video, PowerPoint, Word, Excel, PDF o audio;
// multipart con "archivo") y guarda las secciones (JSON). Al guardar, el código arma los reactivos
// numerados y los recursos de contenido que ven la hoja y el alumno.
export async function POST(req: Request, ctx: RouteContext<"/api/actividades/[id]/manual">) {
  const { id } = await ctx.params;
  const profesor = await profesorActual();
  if (!profesor) return Response.json({ error: "Inicia sesión" }, { status: 401 });
  const db = await leer();
  const actividad = actividadDe(db, id);
  if (!actividad?.manual || !esDelProfesor(db, id, profesor.id)) return Response.json({ error: "Actividad no encontrada" }, { status: 404 });

  if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    const form = await req.formData();
    const archivo = form.get("archivo");
    if (!(archivo instanceof File) || !archivo.size) return Response.json({ error: "Elige el archivo" }, { status: 400 });
    const clase = claseDeArchivo(archivo.name, archivo.type);
    if (!clase) return Response.json({ error: `No se acepta el archivo ${archivo.name}` }, { status: 400 });
    try {
      // Nombre propio por subida: los archivos anteriores no se pisan (el editor puede deshacer sin guardar).
      const [anexo] = (await guardarArchivosContenido([archivo], carpetaManual(id), 1, `${Date.now().toString(36)}-`)).anexos;
      return Response.json({ archivo: anexo.ruta, nombre: anexo.nombre, clase: anexo.clase });
    } catch (e) {
      if (e instanceof ErrorArchivos) {
        const motivo = { cantidad: "Sube un archivo a la vez", tipo: `No se acepta el archivo ${e.nombre}`, tamano: `${e.nombre} es demasiado grande`, total: `${e.nombre} es demasiado grande`, invalido: `${e.nombre} no se pudo leer` }[e.clave];
        return Response.json({ error: motivo }, { status: 400 });
      }
      throw e;
    }
  }

  const cuerpo = (await req.json().catch(() => null)) as { secciones?: unknown } | null;
  if (!cuerpo) return Response.json({ error: "Datos inválidos" }, { status: 400 });
  const formato = leerFormato(actividad.formato);
  const secciones = normalizarSecciones(cuerpo.secciones, id, formato);
  const { reactivos, recursos } = compilarManual(secciones, actividad.temario?.temas?.[0] ?? "");
  // Con entregas, los reactivos (tipo, puntos y clave) no cambian: solo el texto y el contenido.
  const conEntregas = db.entregas.some((e) => e.actividadId === id && e.estado !== "sin_entregar");
  if (conEntregas && !mismosReactivos(actividad.reactivos, reactivos)) {
    return Response.json({ error: "Ya hay entregas: puedes cambiar el contenido, pero no agregar, quitar ni cambiar reactivos." }, { status: 409 });
  }
  modificar((d) => {
    const a = actividadDe(d, id);
    if (!a?.manual) return;
    a.manual = { ...a.manual, secciones };
    // Lo que agregó la solución (pasos, solución por pasos y habilidad) se conserva si el reactivo es el mismo.
    a.reactivos = reactivos.map((r) => {
      const antes = a.reactivos.find((x) => x.numero === r.numero && x.tipo === r.tipo && x.enunciado === r.enunciado);
      return antes ? { ...r, pasos: antes.pasos, solucionPasos: antes.solucionPasos, habilidad: antes.habilidad || r.habilidad, respuesta: r.respuesta || antes.respuesta, etapaCrear: antes.etapaCrear } : r;
    });
    a.recursosReactivos = recursos.length ? recursos : undefined;
    if (a.formato !== "plataforma") a.paginas = paginasEstimadas(a.reactivos, a.instruccionesActividad ? [a.instruccionesActividad] : []);
  });
  return Response.json({ ok: true, reactivos: reactivos.length });
}

function mismosReactivos(antes: Reactivo[], despues: Reactivo[]): boolean {
  return antes.length === despues.length && antes.every((r, i) => r.tipo === despues[i].tipo && r.puntos === despues[i].puntos && (!despues[i].respuesta || r.respuesta === despues[i].respuesta));
}

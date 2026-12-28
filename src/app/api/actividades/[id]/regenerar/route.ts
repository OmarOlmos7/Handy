import { paginasEstimadas } from "@/lib/cuadros-hoja";
import { actividadDe, grupoDe, leer, modificar } from "@/lib/almacen";
import { esDelProfesor } from "@/lib/cuentas";
import { ErrorIA, generarActividad, generarVersiones } from "@/lib/ia";
import { profesorActual } from "@/lib/sesion";
import { detectarIdioma } from "@/lib/i18n/detectar";
import { esIdioma } from "@/lib/i18n/idiomas";
import { temarioComoTexto } from "@/lib/asignaturas";
import { cantidadVersiones } from "@/lib/versiones";
import { esEtiquetaQuiz, leerTiposQuiz, pistaTiposQuiz } from "@/lib/alta-reactivos";

export const maxDuration = 300;

// "Editar actividad": vuelve a generar la hoja con IA a partir del prompt original guardado (que el
// profesor puede cambiar ahí mismo), con los tipos de reactivo, las instrucciones para la actividad
// y los temas actuales. La hoja anterior se guarda para deshacer. Generar no consume créditos.
export async function POST(req: Request, ctx: RouteContext<"/api/actividades/[id]/regenerar">) {
  const { id } = await ctx.params;
  const profesor = await profesorActual();
  if (!profesor) return Response.json({ error: "Inicia sesión" }, { status: 401 });
  const db = await leer();
  const actividad = actividadDe(db, id);
  const grupo = actividad && grupoDe(db, actividad.grupoId);
  if (!actividad || !grupo || !esDelProfesor(db, id, profesor.id)) return Response.json({ error: "Actividad no encontrada" }, { status: 404 });
  if (actividad.origen !== "ia") return Response.json({ error: "Solo se regeneran las actividades creadas con IA." }, { status: 409 });
  if (actividad.manual) return Response.json({ error: "Las actividades de creación manual se editan en su editor." }, { status: 409 });
  if (actividad.importada) return Response.json({ error: "Los reactivos cargados de un examen no se regeneran: edítalos o vuelve a cargar el examen." }, { status: 409 });
  if (db.entregas.some((e) => e.actividadId === id && e.estado !== "sin_entregar")) {
    return Response.json({ error: "Ya hay entregas de alumnos con esta hoja; regenerarla haría que no coincidan." }, { status: 409 });
  }
  const prompt = (actividad.prompt ?? "").trim();
  if (prompt.length < 10) return Response.json({ error: "Escribe qué actividad requieres para volver a generarla." }, { status: 400 });
  const { versiones: pedidas, tipoVersiones: tipoPedido } = (await req.json().catch(() => ({}))) as { versiones?: number; tipoVersiones?: string };
  // Cómo cambian las versiones: lo que pidió ahora o lo que ya tenía.
  const tipoVersiones = tipoPedido === undefined ? actividad.tipoVersiones : tipoPedido === "nuevos" ? "nuevos" : undefined;
  const tipos = esEtiquetaQuiz(actividad.etiqueta) ? leerTiposQuiz(JSON.stringify(actividad.tiposReactivo ?? [])) : [];
  const contexto = [
    prompt,
    pistaTiposQuiz(tipos, actividad.formato ?? "manuscrita"),
    actividad.instruccionesActividad
      ? `Instrucciones para la actividad que escribió el profesor (ya van impresas en la hoja después del nombre del alumno; no las repitas en tus instrucciones):\n${actividad.instruccionesActividad}`
      : "",
    temarioComoTexto(actividad.temario),
  ];
  const idioma = esIdioma(actividad.idioma) ? actividad.idioma : detectarIdioma(`${actividad.titulo}\n${prompt}`);
  const uso = { profesorId: profesor.id, actividadId: id, precision: actividad.precisionDiseno, idioma, variante: actividad.variante };
  try {
    const generada = await generarActividad(
      {
        titulo: actividad.titulo,
        materia: grupo.materia,
        grupo: grupo.nombre,
        prompt: contexto.filter(Boolean).join("\n\n"),
        paginas: actividad.paginas,
        escala: actividad.escala,
        sinSolucion: actividad.sinSolucion,
        formato: actividad.formato,
      },
      uso,
    );
    const nueva = { ...actividad, tipoVersiones, instruccionesAlumno: generada.instrucciones, criterios: generada.criterios, reactivos: generada.reactivos };
    // Versiones B, C…: las que pidió (o las que ya tenía), con los reactivos nuevos.
    const cuantas = actividad.sinSolucion ? 1 : cantidadVersiones(pedidas ?? (actividad.versiones?.length ?? 0) + 1);
    const versiones = cuantas > 1 ? await generarVersiones(nueva, cuantas, uso) : undefined;
    modificar((d) => {
      const a = actividadDe(d, id)!;
      a.hojaAnterior = { instruccionesAlumno: a.instruccionesAlumno, criterios: a.criterios, reactivos: a.reactivos, rubricaConfirmada: a.rubricaConfirmada, versiones: a.versiones };
      a.instruccionesAlumno = generada.instrucciones;
      a.criterios = generada.criterios;
      a.reactivos = generada.reactivos;
      a.versiones = versiones;
      a.tipoVersiones = versiones?.length ? tipoVersiones : undefined;
      a.rubricaConfirmada = false;
      a.solucionIA = undefined;
      a.paginasSolucion = undefined;
      if (!generada.reactivos.some((r) => r.tipo === "carga_archivo")) a.archivosCalifica = undefined;
      if (a.formato !== "plataforma") a.paginas = paginasEstimadas(generada.reactivos, [...generada.instrucciones, ...(a.instruccionesActividad ? [a.instruccionesActividad] : [])]);
    });
    return Response.json({ ok: true, reactivos: generada.reactivos.length });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof ErrorIA ? e.message : "No se pudo volver a generar la actividad." }, { status: 502 });
  }
}

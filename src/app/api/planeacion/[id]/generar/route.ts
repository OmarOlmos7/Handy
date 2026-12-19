import { borrarCarpeta, guardarArchivo, leer, leerArchivo, modificar, slug } from "@/lib/almacen";
import { after } from "next/server";
import { enviarDetonadores } from "@/lib/detonadores-avisos";
import { modelosDe } from "@/lib/configuracion";
import { camposContenidoSimple, cuestionarioContenido, leerPreguntasComprension } from "@/lib/contenido";
import { paginasEstimadas } from "@/lib/cuadros-hoja";
import { ErrorIA, generarActividad, iaDisponible, preguntasComprension } from "@/lib/ia";
import { hayQueLeer, materialParaIA } from "@/lib/material-ia";
import { diccionarioDe } from "@/lib/i18n/diccionario";
import { esIdioma, formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { recortarContenido, recortarPdf } from "@/lib/pdf-texto";
import { esTipoCatalogo, formatoDeOpciones, leerOpciones, promptOpciones } from "@/lib/catalogo-planeacion";
import { calendarioPlaneacion, clavePunto, esTipoRecurso, maximoPedido, siguienteRecurso, textoDePaginas } from "@/lib/planeacion";
import { profesorActual } from "@/lib/sesion";
import type { Actividad, Reactivo } from "@/lib/tipos";

export const maxDuration = 300;

// Da de alta UNA actividad de la planeación en la unidad del temario (y por lo tanto en su módulo de
// la línea de tiempo del curso). La tabla llama esta ruta una vez por cada actividad pedida.
// - Con recurso del libro: se recorta el PDF en sus páginas.
//   · A mano: el recorte es la hoja de la actividad (como una actividad escaneada del profesor).
//   · Digital: la IA transcribe a la plataforma el texto de esas páginas.
//   · Lectura: actividad de contenido con el recorte como material.
// - Sin recurso (no hay libro o no trae ese tipo): la IA la genera con el tema y la planeación.
// Generar actividades no consume créditos (igual que el alta normal).
export async function POST(req: Request, { params }: RouteContext<"/api/planeacion/[id]/generar">) {
  const { id } = await params;
  const profesor = await profesorActual();
  const { t } = await textos();
  const te = t.planeacion.errores;
  if (!profesor) return Response.json({ error: te.sinSesion }, { status: 401 });
  const cuerpo = (await req.json().catch(() => ({}))) as {
    unidad?: unknown;
    tema?: unknown;
    subtema?: unknown;
    tipo?: unknown;
    preguntas?: unknown;
    /** Actividad del libro que eligió el profesor en la ventana de "Actividades Libro Texto". */
    recursoId?: unknown;
    /** Tipo del catálogo de "Actividades IA" con sus opciones. */
    catalogo?: unknown;
    opciones?: unknown;
  };
  const db = await leer();
  const plan = (db.planeaciones ?? []).find((p) => p.id === id && p.profesorId === profesor.id);
  const asignatura = plan && db.asignaturas?.find((a) => a.id === plan.asignaturaId);
  const grupo = plan && db.grupos.find((g) => g.id === plan.grupoId && g.profesorId === profesor.id);
  const iu = Number(cuerpo.unidad);
  const it = Number(cuerpo.tema);
  const unidadTemario = asignatura?.unidades[iu];
  const tema = unidadTemario?.temas[it];
  const unidadPlan = plan?.unidades[iu];
  const tipoCatalogo = esTipoCatalogo(cuerpo.catalogo) ? cuerpo.catalogo : undefined;
  const elegido = typeof cuerpo.recursoId === "string" ? unidadPlan?.recursos.find((r) => r.id === cuerpo.recursoId) : undefined;
  const tipo = elegido?.tipo ?? cuerpo.tipo;
  if (!plan || !asignatura || !grupo || !unidadTemario || !tema || !unidadPlan || (!tipoCatalogo && !esTipoRecurso(tipo))) return Response.json({ error: te.noEncontrada }, { status: 404 });
  // La actividad del libro elegida debe ser del tema y no haberse usado (otra pestaña pudo usarla).
  if (typeof cuerpo.recursoId === "string" && (!elegido || elegido.actividadId || elegido.tema !== it)) return Response.json({ error: te.sinCupo }, { status: 409 });
  // Subtema pedido (renglón de la tabla); -1 = el tema completo (no tiene subtemas).
  const pedido = Number(cuerpo.subtema);
  const subPedido = tema.subtemas.length && Number.isInteger(pedido) && pedido >= 0 && pedido < tema.subtemas.length ? pedido : -1;
  const libro = plan.documentos.find((d) => d.clase === "libro");
  const tipoLibro = esTipoRecurso(tipo) ? tipo : undefined;
  if (!tipoCatalogo && !elegido && tipoLibro && maximoPedido(unidadPlan, it, tipoLibro, Boolean(libro && unidadPlan.paginas), subPedido) <= 0) return Response.json({ error: te.sinCupo }, { status: 409 });
  // Con tipo del catálogo siempre la genera la IA; sin él, la del libro elegida o la siguiente que quede.
  const recurso = tipoCatalogo ? undefined : (elegido ?? (libro && tipoLibro ? siguienteRecurso(unidadPlan, it, tipoLibro, subPedido) : undefined));
  if (!recurso && !iaDisponible()) return Response.json({ error: te.sinIA }, { status: 503 });

  const idiomaGuardado = profesor.config?.idioma;
  const idioma = esIdioma(idiomaGuardado) ? idiomaGuardado : "es";
  const tp = diccionarioDe(idioma).planeacion;
  const fila = unidadPlan.filas.find((f) => f.tema === it);
  // Fecha del subtema en la línea de tiempo de la planeación (la que movió el profesor, si la movió).
  const cal = calendarioPlaneacion(asignatura.unidades, grupo.inicio, grupo.fin, plan.unidades.map((u) => u.fechas))[iu];
  const conSub = tema.subtemas.length > 0;
  const sub = subPedido >= 0 ? subPedido : conSub && recurso?.subtema !== undefined && recurso.subtema >= 0 ? recurso.subtema : conSub ? 0 : -1;
  const periodo = cal?.puntos.find((p) => p.clave === clavePunto(it, sub)) ?? cal?.temas[it];
  const opciones = tipoCatalogo ? leerOpciones(tipoCatalogo, cuerpo.opciones) : undefined;
  // Nombre del tipo: el del catálogo ("Otro" con el nombre que escribió el profesor) o el del recurso del libro.
  const nombreTipo = tipoCatalogo
    ? (tipoCatalogo === "otro" && typeof opciones?.nombre === "string" && opciones.nombre) || tp.catalogo.tipos[tipoCatalogo]
    : tp.tipos[tipoLibro ?? "actividad"];
  // Sin recurso del libro: el tipo y el tema (el nombre de la fila es de la actividad del libro que se propuso).
  const titulo = (recurso?.titulo || `${nombreTipo}: ${subPedido >= 0 ? tema.subtemas[subPedido] : tema.nombre}`).slice(0, 120);
  const actId = slug(titulo);
  const uso = { profesorId: profesor.id, actividadId: actId, idioma, precision: modelosDe(profesor.config).diseno };
  const base: Actividad = {
    id: actId,
    grupoId: grupo.id,
    titulo,
    descripcion: "",
    fechaAplicacion: periodo?.desde ?? new Date().toISOString().slice(0, 10),
    creadaEn: new Date().toISOString(),
    paginas: 1,
    estado: "esperando_entregas",
    instrucciones: "",
    reactivos: [],
    rubricaConfirmada: false,
    escala: 100,
    estiloCorreccion: "margen",
    idioma,
    etiqueta: nombreTipo,
    temario: { asignaturaId: asignatura.id, unidad: unidadTemario.nombre, temas: [tema.nombre, ...(subPedido >= 0 ? [tema.subtemas[subPedido]] : [])] },
  };
  const contexto = [
    `Asignatura: ${asignatura.nombre}. Unidad: ${unidadTemario.nombre}. Tema: ${tema.nombre}${tema.subtemas.length ? ` (subtemas: ${tema.subtemas.join("; ")})` : ""}.`,
    subPedido >= 0 && `La actividad es para el subtema: ${tema.subtemas[subPedido]}.`,
    fila?.actividad && `Actividad propuesta en la planeación: ${fila.actividad}.`,
    fila?.aprendizaje && `Estrategia de aprendizaje del alumno: ${fila.aprendizaje}`,
    plan.prompt && `Indicaciones del profesor para la planeación: ${plan.prompt}`,
    plan.instruccionesActividades && `Instrucciones del profesor por tipo de actividad (síguelas en lo que toque a esta actividad): ${plan.instruccionesActividades}`,
  ].filter(Boolean);

  try {
    if (recurso && libro) {
      const nPaginas = recurso.hasta - recurso.desde + 1;
      if (recurso.tipo === "lectura") {
        // Solo el texto de la lectura, aunque comparta página con otras secciones del libro.
        const { pdf: recorte } = await recortarContenido(leerArchivo(libro.ruta), recurso.desde, recurso.hasta, recurso.inicio, recurso.fin);
        const ruta = guardarArchivo(`actividades/${actId}/anexos/1.pdf`, recorte);
        const instrucciones = [formato(tp.generar.instruccionLectura, { titulo: recurso.titulo, desde: recurso.desde, hasta: recurso.hasta }), ...(recurso.descripcion ? [recurso.descripcion] : [])];
        const nombre = `${recurso.titulo.slice(0, 100)}.pdf`;
        // Contenido simplificado: sin preguntas es solo material para consultar; con preguntas, un
        // cuestionario de opción múltiple (1 intento, calificación inmediata, sin rúbrica ni entregas).
        const cantidad = leerPreguntasComprension(Number(cuerpo.preguntas) > 0, cuerpo.preguntas);
        let preguntas: Reactivo[] = [];
        if (cantidad && iaDisponible()) {
          const material = await materialParaIA([{ ruta, nombre }]);
          if (hayQueLeer(material)) preguntas = cuestionarioContenido(titulo, await preguntasComprension({ titulo, materia: grupo.materia, cantidad, material }, uso), 100, cantidad);
        }
        const tc = diccionarioDe(idioma).contenido;
        Object.assign(base, {
          origen: "contenido",
          contenido: { anexos: [{ ruta, nombre, clase: "pdf", bytes: recorte.length }], entrega: "digital", ...(preguntas.length ? { comprension: preguntas.length } : {}) },
          instruccionesAlumno: [...instrucciones, preguntas.length ? tc.instruccionesCuestionario : tc.instruccionesMaterial],
          ...camposContenidoSimple(preguntas),
        });
      } else if (recurso.formato === "plataforma" && !libro.sinTexto) {
        const paginas = JSON.parse(leerArchivo(libro.textos).toString("utf8")) as string[];
        const prompt = [
          `Transcribe fielmente a la plataforma esta actividad del libro de texto: "${recurso.titulo}"${recurso.descripcion ? ` (${recurso.descripcion})` : ""}. Conserva sus preguntas, datos y orden; solo adapta el tipo de reactivo para contestarse en la app.`,
          ...contexto,
          `Texto de las páginas del libro:\n${textoDePaginas(paginas, recurso.desde, recurso.hasta, 30_000)}`,
        ].join("\n\n");
        const generada = await generarActividad({ titulo, materia: grupo.materia, grupo: grupo.nombre, prompt, escala: 100, formato: "plataforma" }, uso);
        Object.assign(base, {
          origen: "ia",
          formato: "plataforma",
          prompt: prompt.slice(0, 4000),
          instruccionesAlumno: generada.instrucciones,
          criterios: generada.criterios,
          reactivos: generada.reactivos,
          paginas: paginasEstimadas(generada.reactivos, generada.instrucciones),
        });
      } else {
        // A mano: la hoja es el recorte del libro, como si el profesor la hubiera escaneado.
        const recorte = await recortarPdf(leerArchivo(libro.ruta), recurso.desde, recurso.hasta);
        const ruta = guardarArchivo(`actividades/${actId}/hoja/1.pdf`, recorte);
        Object.assign(base, { origen: "escaneada", archivos: [ruta], paginas: Math.max(1, Math.min(20, nPaginas)), instrucciones: recurso.descripcion });
      }
    } else {
      // Con tipo del catálogo, el código arma el pedido con las opciones que eligió el profesor.
      const pedido = tipoCatalogo && opciones ? promptOpciones(tipoCatalogo, opciones) : `Diseña una actividad de tipo "${nombreTipo}" para este tema.`;
      const prompt = [pedido, ...contexto].join("\n\n");
      const formato = opciones && formatoDeOpciones(opciones) === "plataforma" ? "plataforma" : undefined;
      const generada = await generarActividad({ titulo, materia: grupo.materia, grupo: grupo.nombre, prompt, escala: 100, ...(formato ? { formato } : {}) }, uso);
      Object.assign(base, {
        origen: "ia",
        ...(formato ? { formato } : {}),
        prompt: prompt.slice(0, 4000),
        instruccionesAlumno: generada.instrucciones,
        criterios: generada.criterios,
        reactivos: generada.reactivos,
        paginas: paginasEstimadas(generada.reactivos, generada.instrucciones),
      });
    }
  } catch (e) {
    console.error(e);
    borrarCarpeta(`actividades/${actId}`);
    return Response.json({ error: e instanceof ErrorIA ? e.message : te.noSeLeyo }, { status: 502 });
  }

  const guardada = modificar((db) => {
    const p = db.planeaciones?.find((x) => x.id === id && x.profesorId === profesor.id);
    const u = p?.unidades[iu];
    if (!p || !u) return false;
    const r = recurso && u.recursos.find((x) => x.id === recurso.id);
    // Otra pestaña pudo usar el mismo recurso mientras tanto: no se da de alta dos veces.
    if (r?.actividadId) return false;
    if (r) {
      r.actividadId = actId;
      // Un recurso del tema en general queda en el subtema que lo pidió.
      if (subPedido >= 0 && (r.subtema === undefined || r.subtema < 0)) r.subtema = subPedido;
    }
    u.generadas.push(actId);
    p.actualizadaEn = new Date().toISOString();
    db.actividades.unshift(base);
    return true;
  });
  if (!guardada) {
    borrarCarpeta(`actividades/${actId}`);
    return Response.json({ error: te.sinCupo }, { status: 409 });
  }
  // Detonador de actividades: si ya está publicada, el aviso al grupo sale enseguida.
  after(() => enviarDetonadores().catch((e) => console.error("Detonador de actividades", e)));
  return Response.json({ id: actId, titulo });
}

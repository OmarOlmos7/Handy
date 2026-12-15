import { borrarCarpeta, guardarArchivo, leerArchivo, modificar, slug } from "@/lib/almacen";
import { limpiarUnidades } from "@/lib/asignaturas";
import { modelosDe } from "@/lib/configuracion";
import { nuevoCodigoCurso } from "@/lib/cuentas";
import { textoDeDocx } from "@/lib/docx";
import { contenidoDeClase, esPdf, esTextoPlano } from "@/lib/firma-archivo";
import { ErrorIA, iaDisponible } from "@/lib/ia";
import { analizarPlaneacion } from "@/lib/ia-planeacion";
import { leerCatalogo } from "@/lib/catalogo-planeacion";
import { esIdioma, formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { paginasDePdf, recortarPdf, textosDePdf } from "@/lib/pdf-texto";
import {
  MAX_BYTES_DOCUMENTO,
  MAX_BYTES_PLANEACION,
  MAX_DOCUMENTOS,
  esClaseDocumento,
  indiceDeLibro,
  paginasDeUnidades,
  pareceEscaneado,
  repartirTexto,
} from "@/lib/planeacion";
import { profesorActual } from "@/lib/sesion";
import type { DocumentoPlaneacion, UnidadAsignatura } from "@/lib/tipos";

export const maxDuration = 300;

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const normal = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
/** Mismo nombre sin importar acentos, mayúsculas ni espacios. */
const mismoNombre = (a: string, b: string) => normal(a) === normal(b);
/** Páginas del principio del libro que se leen completas (casi siempre ahí está el índice). */
const PAGINAS_INDICE = 14;

// Nueva planeación didáctica: guarda los documentos, extrae su texto por página (sin IA), la IA
// propone la asignatura con sus unidades (y las páginas del libro de cada una) y se dan de alta la
// asignatura, el curso (con su grupo y fechas) y la planeación. Las unidades del libro se leen
// después, una por una, desde la tabla (/api/planeacion/[id]/unidad). No consume créditos.
export async function POST(req: Request) {
  const profesor = await profesorActual();
  const { t } = await textos();
  const te = t.planeacion.errores;
  if (!profesor) return Response.json({ error: te.sinSesion }, { status: 401 });
  const form = await req.formData();
  const indicaciones = String(form.get("indicaciones") ?? "").trim().slice(0, 4000);
  const grupo = String(form.get("grupo") ?? "").trim().slice(0, 40);
  const inicio = String(form.get("inicio") ?? "");
  const fin = String(form.get("fin") ?? "");
  const nombreDado = String(form.get("nombre") ?? "").trim().slice(0, 120);
  const nivelDado = String(form.get("nivel") ?? "").trim().slice(0, 120);
  const archivos = form.getAll("archivos").filter((f): f is File => f instanceof File && f.size > 0);
  const clases = form.getAll("clases").map(String);
  const catalogo = leerCatalogo(String(form.get("catalogo") ?? ""));

  if (!grupo) return Response.json({ error: te.sinGrupo }, { status: 400 });
  if (!FECHA.test(inicio) || !FECHA.test(fin)) return Response.json({ error: te.sinFechas }, { status: 400 });
  if (fin < inicio) return Response.json({ error: te.fechasAlReves }, { status: 400 });
  if (archivos.length === 0) return Response.json({ error: te.sinDocumentos }, { status: 400 });
  if (archivos.length > MAX_DOCUMENTOS) return Response.json({ error: formato(te.muchos, { n: MAX_DOCUMENTOS }) }, { status: 400 });
  if (archivos.reduce((s, f) => s + f.size, 0) > MAX_BYTES_PLANEACION) return Response.json({ error: te.total }, { status: 400 });
  if (!iaDisponible()) return Response.json({ error: te.sinIA }, { status: 503 });

  const id = slug(`planeacion-${nombreDado || grupo}`);
  const carpeta = `planeaciones/${id}`;
  const documentos: DocumentoPlaneacion[] = [];
  const textosPorDoc: string[][] = [];
  try {
    for (const [i, archivo] of archivos.entries()) {
      const clase = esClaseDocumento(clases[i]) ? clases[i] : "trabajo";
      const nombre = archivo.name.replace(/[\\/]/g, "_").slice(0, 120) || `documento-${i + 1}`;
      if (archivo.size > MAX_BYTES_DOCUMENTO) return Response.json({ error: formato(te.archivoGrande, { nombre }) }, { status: 400 });
      const datos = Buffer.from(await archivo.arrayBuffer());
      const ext = nombre.toLowerCase().split(".").pop();
      let paginas: string[];
      let extension: string;
      if (esPdf(datos)) {
        paginas = await textosDePdf(datos).catch(() => [] as string[]);
        if (paginas.length === 0) paginas = Array.from({ length: await paginasDePdf(datos) }, () => "");
        extension = "pdf";
      } else if (clase === "libro") {
        return Response.json({ error: te.libroPdf }, { status: 400 });
      } else if (ext === "docx" && contenidoDeClase(datos, "word")) {
        paginas = [textoDeDocx(datos) ?? ""];
        extension = "docx";
      } else if ((ext === "txt" || ext === "md") && esTextoPlano(datos)) {
        paginas = [datos.toString("utf8")];
        extension = "txt";
      } else {
        return Response.json({ error: formato(te.archivoInvalido, { nombre }) }, { status: 400 });
      }
      const ruta = guardarArchivo(`${carpeta}/documento-${i + 1}.${extension}`, datos);
      const rutaTextos = guardarArchivo(`${carpeta}/textos-${i + 1}.json`, Buffer.from(JSON.stringify(paginas)));
      documentos.push({ ruta, nombre, clase, paginas: paginas.length, textos: rutaTextos, ...(extension === "pdf" && pareceEscaneado(paginas) ? { sinTexto: true } : {}) });
      textosPorDoc.push(paginas);
    }
  } catch (e) {
    console.error(e);
    borrarCarpeta(carpeta);
    return Response.json({ error: te.noSeLeyo }, { status: 400 });
  }

  // El libro de texto (el primero que se marcó así) da las páginas de cada unidad.
  const iLibro = documentos.findIndex((d) => d.clase === "libro");
  const libro = iLibro >= 0 ? documentos[iLibro] : undefined;
  const textosLibro = iLibro >= 0 ? textosPorDoc[iLibro] : [];
  const apoyo = documentos
    .map((d, i) => ({ d, texto: textosPorDoc[i].join("\n\n").trim() }))
    .filter(({ d, texto }) => d.clase !== "libro" && texto)
    .map(({ d, texto }) => ({ nombre: `${t.planeacion.clases[d.clase]}: ${d.nombre}`, texto }));
  // Del libro con texto: sus primeras páginas completas (índice) y el principio de cada página.
  if (libro && !libro.sinTexto) apoyo.push({ nombre: `${t.planeacion.clases.libro}: ${libro.nombre} (primeras páginas)`, texto: textosLibro.slice(0, PAGINAS_INDICE).map((x, i) => `[p${i + 1}] ${x}`).join("\n\n") });
  const idiomaGuardado = profesor.config?.idioma;
  const idioma = esIdioma(idiomaGuardado) ? idiomaGuardado : undefined;
  const uso = { profesorId: profesor.id, idioma, precision: modelosDe(profesor.config).diseno };

  let unidades: UnidadAsignatura[] = [];
  let paginasUnidad: ({ desde: number; hasta: number } | undefined)[] = [];
  let nombre = nombreDado;
  let nivel = nivelDado;
  let programa = "";
  try {
    const libroPdf = libro?.sinTexto ? Buffer.from(await recortarPdf(leerArchivo(libro.ruta), 1, 30)) : undefined;
    const r = await analizarPlaneacion(
      {
        indicaciones,
        apoyo: repartirTexto(apoyo),
        indiceLibro: libro && !libro.sinTexto ? indiceDeLibro(textosLibro) : undefined,
        paginasLibro: libro?.paginas,
        libroPdf,
        nombre: nombreDado,
        nivel: nivelDado,
      },
      uso,
    );
    // Cada unidad se limpia sola para no perder la pareja unidad ↔ páginas del libro.
    const pares = r.unidades.map((u) => ({ u: limpiarUnidades([u])[0], paginas: { desde: u.paginaInicioLibro, hasta: u.paginaFinLibro } })).filter((p) => p.u && p.u.temas.length > 0);
    unidades = pares.map((p) => p.u);
    paginasUnidad = libro ? paginasDeUnidades(pares.map((p) => (p.paginas.desde > 0 ? p.paginas : undefined)), libro.paginas) : pares.map(() => undefined);
    nombre ||= r.nombre.trim().slice(0, 120);
    nivel ||= r.nivel.trim().slice(0, 120);
    programa = r.programa.trim().slice(0, 200);
  } catch (e) {
    console.error(e);
    borrarCarpeta(carpeta);
    return Response.json({ error: e instanceof ErrorIA ? e.message : te.noSeLeyo }, { status: 502 });
  }
  if (unidades.length === 0) {
    borrarCarpeta(carpeta);
    return Response.json({ error: te.sinTemas }, { status: 422 });
  }

  const ahora = new Date().toISOString();
  const materia = nombre || t.profesor.asignaturas.errores.sinNombre;
  const anioInicio = inicio.slice(0, 4);
  const anioFin = fin.slice(0, 4);
  // Solo el número o la letra ("3B") se muestra como "Grupo 3B"; un nombre completo se respeta.
  const nombreGrupo = /^[\p{L}\d]{1,6}$/u.test(grupo) ? `Grupo ${grupo}` : grupo;
  const ciclo = anioInicio === anioFin ? anioInicio : `${anioInicio}-${anioFin}`;
  modificar((db) => {
    // Al dar de alta la planeación se actualiza lo que ya existía (pedido de Omar, 2026-12-15): la
    // asignatura del mismo nombre recibe el temario nuevo y el curso de la misma materia y grupo, sus
    // fechas (la línea de tiempo del curso) y la asignatura. Si no existen, se crean.
    const asignatura = db.asignaturas?.find((a) => a.profesorId === profesor.id && mismoNombre(a.nombre, materia));
    let asignaturaId: string;
    if (asignatura) {
      asignatura.unidades = unidades;
      if (nivel) asignatura.nivel = nivel;
      asignatura.actualizadaEn = ahora;
      asignaturaId = asignatura.id;
    } else {
      asignaturaId = slug(materia);
      (db.asignaturas ??= []).unshift({ id: asignaturaId, profesorId: profesor.id, nombre: materia, nivel: nivel || undefined, unidades, origen: "archivo", creadaEn: ahora, actualizadaEn: ahora });
    }
    const curso = db.grupos.find((g) => g.profesorId === profesor.id && !g.archivado && mismoNombre(g.materia, materia) && mismoNombre(g.nombre, nombreGrupo));
    let grupoId: string;
    if (curso) {
      Object.assign(curso, { inicio, fin, ciclo, asignaturaId });
      grupoId = curso.id;
    } else {
      grupoId = slug(`${materia}-${grupo}`);
      db.grupos.push({
        id: grupoId,
        profesorId: profesor.id,
        codigo: nuevoCodigoCurso(materia, db.grupos.map((g) => g.codigo ?? "")),
        materia,
        nombre: nombreGrupo,
        ciclo,
        alumnos: [],
        inicio,
        fin,
        asignaturaId,
      });
    }
    (db.planeaciones ??= []).unshift({
      id,
      profesorId: profesor.id,
      grupoId,
      asignaturaId,
      prompt: indicaciones,
      catalogo,
      documentos,
      unidades: unidades.map((_, i) => ({ ...(paginasUnidad[i] ? { paginas: paginasUnidad[i] } : {}), filas: [], recursos: [], generadas: [] })),
      programa: programa || undefined,
      nivel: nivel || undefined,
      creadaEn: ahora,
      actualizadaEn: ahora,
    });
  });
  return Response.json({ id });
}

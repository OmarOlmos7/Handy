import { leer, leerArchivo, modificar } from "@/lib/almacen";
import { modelosDe } from "@/lib/configuracion";
import { ErrorIA, iaDisponible } from "@/lib/ia";
import { analizarUnidadLibro } from "@/lib/ia-planeacion";
import { esIdioma } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { recortarPdf } from "@/lib/pdf-texto";
import { MAX_PAGINAS_ESCANEADAS, limpiarUnidadIA, textoDePaginas } from "@/lib/planeacion";
import { profesorActual } from "@/lib/sesion";

export const maxDuration = 300;

// La IA lee una unidad en el libro de texto: propone el renglón de cada tema (actividad y
// estrategias) y ubica los recursos del libro (diagnóstico, lecturas, actividades…) con sus páginas.
// Si se vuelve a leer, los recursos que ya se usaron para dar de alta actividades se conservan.
export async function POST(req: Request, { params }: RouteContext<"/api/planeacion/[id]/unidad">) {
  const { id } = await params;
  const profesor = await profesorActual();
  const { t } = await textos();
  const te = t.planeacion.errores;
  if (!profesor) return Response.json({ error: te.sinSesion }, { status: 401 });
  const { unidad: n } = (await req.json().catch(() => ({}))) as { unidad?: unknown };
  const db = await leer();
  const plan = (db.planeaciones ?? []).find((p) => p.id === id && p.profesorId === profesor.id);
  const asignatura = plan && db.asignaturas?.find((a) => a.id === plan.asignaturaId);
  const i = Number(n);
  const unidadTemario = asignatura?.unidades[i];
  const unidadPlan = plan?.unidades[i];
  if (!plan || !asignatura || !unidadTemario || !unidadPlan) return Response.json({ error: te.noEncontrada }, { status: 404 });
  if (!iaDisponible()) return Response.json({ error: te.sinIA }, { status: 503 });

  const libro = plan.documentos.find((d) => d.clase === "libro");
  const rango = libro ? unidadPlan.paginas : undefined;
  let textoLibro: string | undefined;
  let pdfUnidad: { datos: Buffer; primeraPagina: number } | undefined;
  if (libro && rango) {
    if (libro.sinTexto) {
      const hasta = Math.min(rango.hasta, rango.desde + MAX_PAGINAS_ESCANEADAS - 1);
      pdfUnidad = { datos: Buffer.from(await recortarPdf(leerArchivo(libro.ruta), rango.desde, hasta)), primeraPagina: rango.desde };
    } else {
      const paginas = JSON.parse(leerArchivo(libro.textos).toString("utf8")) as string[];
      textoLibro = textoDePaginas(paginas, rango.desde, rango.hasta);
    }
  }
  const idiomaGuardado = profesor.config?.idioma;
  try {
    const salida = await analizarUnidadLibro(
      { asignatura: asignatura.nombre, unidad: unidadTemario.nombre, temas: unidadTemario.temas, indicaciones: plan.prompt, textoLibro, pdfUnidad },
      { profesorId: profesor.id, idioma: esIdioma(idiomaGuardado) ? idiomaGuardado : undefined, precision: modelosDe(profesor.config).diseno },
    );
    const sello = Date.now().toString(36);
    const { filas, recursos } = limpiarUnidadIA(
      salida,
      unidadTemario.temas.map((x) => x.nombre),
      rango,
      (k) => `r${i + 1}-${sello}-${k}`,
      unidadTemario.temas.map((x) => x.subtemas),
    );
    modificar((db) => {
      const p = db.planeaciones?.find((x) => x.id === id && x.profesorId === profesor.id);
      const u = p?.unidades[i];
      if (!p || !u) return;
      const usados = u.recursos.filter((r) => r.actividadId);
      // Los recursos ya usados se conservan; de los nuevos se quitan los que caen en las mismas páginas.
      const nuevos = recursos.filter((r) => !usados.some((x) => x.tipo === r.tipo && x.desde === r.desde));
      u.filas = filas;
      u.recursos = [...usados, ...nuevos].sort((a, b) => a.desde - b.desde);
      u.analizada = true;
      p.actualizadaEn = new Date().toISOString();
    });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof ErrorIA ? e.message : te.noSeLeyo }, { status: 502 });
  }
  return Response.json({ ok: true });
}

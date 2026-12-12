// Planeación didáctica de un curso: encabezado como el formato de planeación docente y la tabla por
// unidad. La usan la página de la planeación y la vista "Planeación académica" del curso.
import { notFound } from "next/navigation";
import { IconoIA } from "./nueva-planeacion";
import { BorrarPlaneacion, TablaPlaneacion, type UnidadTabla } from "./tabla-planeacion";
import { BotonLink, Encabezado, fechaLarga } from "./ui";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { TIPOS_RECURSO, agruparPorTema, contarRecursos, maximoPedido, periodosPlaneacion, semanasDe, type Periodo } from "@/lib/planeacion";
import { datosProfesor } from "@/lib/sesion";
import type { TipoRecursoLibro } from "@/lib/tipos";

/** Tabla de planeación didáctica de un curso, con la lectura del libro y la generación de actividades por unidad. */
export async function VistaPlaneacion({ planId, enCurso = false }: { planId: string; /** Desde la administración del curso: las migas regresan al curso. */ enCurso?: boolean }) {
  const { profesor, db } = await datosProfesor();
  const plan = (db.planeaciones ?? []).find((p) => p.id === planId && p.profesorId === profesor.id);
  if (!plan) notFound();
  const { t, locale } = await textos();
  const tp = t.planeacion;
  const grupo = db.grupos.find((g) => g.id === plan.grupoId);
  const asignatura = db.asignaturas?.find((a) => a.id === plan.asignaturaId);
  const unidadesTemario = asignatura?.unidades ?? [];
  const periodos = periodosPlaneacion(unidadesTemario, grupo?.inicio, grupo?.fin);
  const libro = plan.documentos.find((d) => d.clase === "libro");
  const escribir = (p?: Periodo) => (p ? formato(tp.tabla.del, { desde: fechaLarga(p.desde, locale), hasta: fechaLarga(p.hasta, locale) }) : undefined);
  const actividades = new Map(db.actividades.map((a) => [a.id, a]));

  const unidades: UnidadTabla[] = unidadesTemario.map((u, i) => {
    const up = plan.unidades[i] ?? { filas: [], recursos: [], generadas: [] };
    const hayLibro = Boolean(libro && up.paginas);
    return {
      indice: i,
      nombre: u.nombre,
      periodo: escribir(periodos[i]?.unidad),
      semanas: periodos[i]?.unidad ? semanasDe(periodos[i].unidad!) : undefined,
      paginas: libro ? up.paginas : undefined,
      analizada: Boolean(up.analizada),
      filas: up.filas,
      totales: contarRecursos(up.recursos),
      temas: u.temas.map((tema, it) => {
        const p = periodos[i]?.temas[it];
        const libres = contarRecursos(up.recursos, { tema: it, libres: true });
        return {
          nombre: tema.nombre,
          subtemas: tema.subtemas,
          periodo: escribir(p),
          semanas: p ? semanasDe(p) : undefined,
          libres,
          maximos: Object.fromEntries(
            TIPOS_RECURSO.map((tipo) => [tipo, { max: up.analizada ? maximoPedido(up, it, tipo, hayLibro) : 0, conIA: libres[tipo] === 0 }]),
          ) as Record<TipoRecursoLibro, { max: number; conIA: boolean }>,
        };
      }),
      // Solo las actividades que siguen existiendo (el profesor pudo borrar alguna), acomodadas en su
      // tema (el del recurso del libro o el del temario de la actividad) y su subtema.
      generadas: agruparPorTema(
        u.temas,
        up.generadas
          .map((aid) => actividades.get(aid))
          .filter((a) => a !== undefined)
          .map((a) => {
            const r = up.recursos.find((x) => x.actividadId === a.id);
            const temaNombre = a.temario?.temas?.[0];
            const tema = r ? r.tema : temaNombre !== undefined ? u.temas.findIndex((x) => x.nombre === temaNombre) : -1;
            return {
              tema,
              subtema: r?.subtema,
              texto: [a.titulo, r?.descripcion ?? ""].join(" "),
              valor: { id: a.id, titulo: a.titulo, detalle: `${a.etiqueta ?? ""} · ${r ? formato(tp.generar.conLibro, { desde: r.desde, hasta: r.hasta }) : tp.generar.conIA}` },
            };
          }),
      ),
    };
  });

  const encabezado: [string, string | undefined][] = [
    [tp.encabezado.programa, plan.programa],
    [tp.encabezado.asignatura, asignatura?.nombre],
    [tp.encabezado.curso, grupo ? `${grupo.nombre} · ${grupo.codigo ?? ""}` : undefined],
    [tp.encabezado.ciclo, grupo?.ciclo],
    [tp.encabezado.periodo, grupo?.inicio && grupo.fin ? `${fechaLarga(grupo.inicio, locale)} – ${fechaLarga(grupo.fin, locale)}` : undefined],
    [tp.encabezado.nivel, plan.nivel ?? asignatura?.nivel],
    [tp.encabezado.docente, profesor.nombre],
    [tp.encabezado.documentos, plan.documentos.map((d) => `${tp.clases[d.clase]}: ${d.nombre}`).join(" · ")],
  ];

  return (
    <>
      <Encabezado
        migas={
          enCurso && grupo
            ? [
                { texto: t.profesor.comun.panel, href: "/profesor" },
                { texto: `${grupo.materia} · ${grupo.nombre}`, href: `/profesor/grupos/${grupo.id}` },
              ]
            : [
                { texto: t.profesor.comun.panel, href: "/profesor" },
                { texto: tp.titulo, href: "/profesor/planeacion" },
              ]
        }
        titulo={asignatura?.nombre ?? tp.titulo}
        subtitulo={grupo ? `${grupo.materia} · ${grupo.nombre}` : undefined}
        acciones={
          <>
            {grupo && (
              <BotonLink href={`/profesor/grupos/${grupo.id}`} variante="secundario">
                {tp.generar.irCurso}
              </BotonLink>
            )}
            {asignatura && (
              <BotonLink href={`/profesor/asignaturas/${asignatura.id}`} variante="secundario">
                {t.profesor.asignaturas.titulo}
              </BotonLink>
            )}
          </>
        }
      />
      <div className="mb-6 overflow-hidden rounded-xl ring-1 ring-slate-300">
        <div className="flex items-center justify-center gap-2 bg-[#2c4a74] px-4 py-3 text-center text-sm font-bold tracking-wide text-white">
          <IconoIA /> {tp.encabezado.titulo}
        </div>
        <dl className="grid bg-[#e6eef8] text-sm sm:grid-cols-2">
          {encabezado
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="border-b border-r border-slate-300/70 px-4 py-2">
                <dt className="inline font-semibold text-slate-800">{k}: </dt>
                <dd className="inline text-slate-700">{v}</dd>
              </div>
            ))}
        </dl>
        {plan.prompt && (
          <p className="bg-white px-4 py-2 text-xs text-slate-600">
            <b>{tp.encabezado.indicaciones}:</b> {plan.prompt}
          </p>
        )}
      </div>
      <TablaPlaneacion planId={plan.id} grupoId={plan.grupoId} hayLibro={Boolean(libro)} unidades={unidades} />
      <p className="mt-4 text-xs text-slate-500">{tp.generar.nota}</p>
      <div className="mt-8 text-right">
        <BorrarPlaneacion id={plan.id} />
      </div>
    </>
  );
}

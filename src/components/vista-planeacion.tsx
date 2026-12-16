// Planeación didáctica de un curso: encabezado como el formato de planeación docente y la tabla por
// unidad. La usan la página de la planeación y la vista "Planeación académica" del curso.
import { notFound } from "next/navigation";
import { IconoIA } from "./nueva-planeacion";
import { BorrarPlaneacion, PlaneacionInteractiva, type ActividadGenerada, type UnidadTabla } from "./tabla-planeacion";
import { BotonLink, Encabezado, fechaLarga } from "./ui";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { iconoTipoActividad } from "@/lib/iconos-tipo";
import { sincronizarPendientes } from "@/app/acciones-planeacion";
import { catalogoDe } from "@/lib/catalogo-planeacion";
import { TIPOS_RECURSO, asignadasDelCurso, calendarioPlaneacion, contarRecursos, generadasPorTema, periodosPlaneacion, semanasDe, type GeneradaPlaneacion, type Periodo } from "@/lib/planeacion";
import { datosProfesor } from "@/lib/sesion";

/** Tabla de planeación didáctica de un curso, con la lectura del libro y la generación de actividades por unidad. */
export async function VistaPlaneacion({ planId, enCurso = false }: { planId: string; /** Desde la administración del curso: las migas regresan al curso. */ enCurso?: boolean }) {
  const primera = await datosProfesor();
  const previa = (primera.db.planeaciones ?? []).find((p) => p.id === planId && p.profesorId === primera.profesor.id);
  if (!previa) notFound();
  // Planeaciones de antes de la línea de tiempo: sus actividades toman la fecha y el subtema (una vez).
  const { profesor, db } = (await sincronizarPendientes(previa.grupoId)) ? await datosProfesor() : primera;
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
  // En el orden de su fecha, como en la vista del curso.
  const ordenar = (l: GeneradaPlaneacion[]) => [...l].sort((x, y) => x.actividad.fechaAplicacion.localeCompare(y.actividad.fechaAplicacion) || x.actividad.titulo.localeCompare(y.actividad.titulo));
  const aTabla = ({ actividad: a, recurso: r }: GeneradaPlaneacion): ActividadGenerada => ({
    id: a.id,
    titulo: a.titulo,
    fecha: a.fechaAplicacion,
    icono: iconoTipoActividad(a.etiqueta ?? ""),
    detalle: `${a.etiqueta ?? ""} · ${r ? formato(tp.generar.conLibro, { desde: r.desde, hasta: r.hasta }) : tp.generar.conIA}`,
  });

  // Las que salieron de alguna planeación del curso; las demás del curso son "Actividades Asignadas".
  const deLaPlaneacion = new Set((db.planeaciones ?? []).filter((p) => p.grupoId === plan.grupoId).flatMap((p) => p.unidades.flatMap((u) => u.generadas)));
  const delCurso = db.actividades.filter((a) => a.grupoId === plan.grupoId);
  const aAsignada = (a: (typeof delCurso)[number]): ActividadGenerada => ({
    id: a.id,
    titulo: a.titulo,
    fecha: a.fechaAplicacion,
    icono: iconoTipoActividad(a.etiqueta ?? ""),
    detalle: a.etiqueta ?? "",
  });
  const asignadasPorUnidad = asignadasDelCurso(
    unidadesTemario,
    calendarioPlaneacion(unidadesTemario, grupo?.inicio, grupo?.fin, unidadesTemario.map((_, i) => plan.unidades[i]?.fechas)),
    plan.grupoId,
    delCurso,
    deLaPlaneacion,
  );
  const porFechaA = (l: typeof delCurso) => [...l].sort((x, y) => x.fechaAplicacion.localeCompare(y.fechaAplicacion) || x.titulo.localeCompare(y.titulo));

  const unidades: UnidadTabla[] = unidadesTemario.map((u, i) => {
    const asignadas = asignadasPorUnidad[i];
    const up = plan.unidades[i] ?? { filas: [], recursos: [], generadas: [] };
    return {
      indice: i,
      nombre: u.nombre,
      periodo: escribir(periodos[i]?.unidad),
      semanas: periodos[i]?.unidad ? semanasDe(periodos[i].unidad!) : undefined,
      paginas: libro ? up.paginas : undefined,
      analizada: Boolean(up.analizada),
      filas: up.filas,
      totales: contarRecursos(up.recursos),
      temas: (() => {
        const g = generadasPorTema(u.temas, up, actividades);
        return u.temas.map((tema, it) => {
          // Un renglón por subtema (o uno con el tema, si no tiene subtemas) para ver y generar sus actividades.
          const subs = tema.subtemas.length ? tema.subtemas.map((nombre, k) => ({ k, nombre })) : [{ k: -1, nombre: tema.nombre }];
          return {
            nombre: tema.nombre,
            subtemas: tema.subtemas,
            generales: tema.subtemas.length ? contarRecursos(up.recursos, { tema: it, libres: true, subtema: -1 }) : contarRecursos([]),
            general: tema.subtemas.length ? ordenar(g.temas[it]?.general ?? []).map(aTabla) : [],
            asignadasGeneral: tema.subtemas.length ? porFechaA(asignadas.temas[it]?.general ?? []).map(aAsignada) : [],
            renglones: subs.map(({ k, nombre }) => {
              // Actividades del libro que sirven al renglón: las del subtema y las del tema en general.
              const recursos = up.recursos
                .filter((r) => r.tema === it && (k < 0 || r.subtema === undefined || r.subtema < 0 || r.subtema === k))
                .sort((a, b) => TIPOS_RECURSO.indexOf(a.tipo) - TIPOS_RECURSO.indexOf(b.tipo) || a.desde - b.desde)
                .map((r) => ({ id: r.id, tipo: r.tipo, titulo: r.titulo, desde: r.desde, hasta: r.hasta, descripcion: r.descripcion, usada: Boolean(r.actividadId) }));
              const asignadasRenglon = porFechaA(k >= 0 ? (asignadas.temas[it]?.subtemas[k] ?? []) : (asignadas.temas[it]?.general ?? [])).map(aAsignada);
              return { subtema: k, nombre, recursos, asignadas: asignadasRenglon, actividades: ordenar(k >= 0 ? (g.temas[it]?.subtemas[k] ?? []) : (g.temas[it]?.general ?? [])).map(aTabla) };
            }),
          };
        });
      })(),
      // Las de toda la unidad (sin tema reconocible).
      generadas: ordenar(generadasPorTema(u.temas, up, actividades).unidad).map(aTabla),
      asignadas: porFechaA(asignadas.unidad).map(aAsignada),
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
        {plan.instruccionesActividades && (
          <p className="border-t border-slate-200 bg-white px-4 py-2 text-xs text-slate-600">
            <b>{tp.nueva.instruccionesTipos}:</b> {plan.instruccionesActividades}
          </p>
        )}
      </div>
      {/* Línea de tiempo (debajo de los datos) y la tabla por unidad: comparten las fechas de los subtemas. */}
      <PlaneacionInteractiva
        planId={plan.id}
        grupoId={plan.grupoId}
        hayLibro={Boolean(libro)}
        catalogo={catalogoDe(plan)}
        unidades={unidades}
        inicio={grupo?.inicio}
        fin={grupo?.fin}
        fechas={unidadesTemario.map((_, i) => plan.unidades[i]?.fechas ?? {})}
      />
      <p className="mt-4 text-xs text-slate-500">{tp.generar.nota}</p>
      <div className="mt-8 text-right">
        <BorrarPlaneacion id={plan.id} />
      </div>
    </>
  );
}

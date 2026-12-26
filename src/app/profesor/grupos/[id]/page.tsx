import type { Metadata } from "next";
import { conPuntaje } from "@/lib/modalidad";
import { notFound } from "next/navigation";
import { LineaTiempoCurso } from "@/components/linea-tiempo-curso";
import { BarraUnidades, BotonNuevaActividad, SeccionUnidad, SeleccionUnidades } from "@/components/unidades-curso";
import { DirectorioActividades } from "@/components/copiar-elemento";
import { directorioActividades, tituloCopia } from "@/lib/copiar";
import { FilaActividad } from "@/components/fila-actividad";
import { AccesosCursoMovil } from "@/components/herramientas-curso";
import { ActividadesProyecto } from "@/components/actividades-proyecto";
import { BasculanteVista, vistaPedida } from "@/components/vista-actividades";
import { ResumenCategoria } from "@/components/resumen-categoria";
import { BotonLink, Encabezado, Tarjeta, colorCalificacion, fechaLarga } from "@/components/ui";
import { entregasDe, grupoDe } from "@/lib/almacen";
import { avanceActividadGrupo, resumenActividadesGrupo } from "@/lib/avance-actividades-grupo";
import { ahoraEnMexico } from "@/lib/asesorias";
import { asignaturaDelCurso } from "@/lib/asignaturas";
import { avanceGrupo } from "@/lib/avance-grupo";
import { agruparPorUnidad, avanceDelPeriodo, iconoUnidad, lineaTiempoCurso } from "@/lib/linea-tiempo";
import { colorUnidad } from "@/lib/mapa-temario";
import { colorTipo, iconoTipoActividad } from "@/lib/iconos-tipo";
import { estadoEnvio } from "@/lib/periodo";
import { ZonaSoltar } from "@/components/zona-soltar";
import { agruparTemaSubtema, porFecha } from "@/lib/planeacion";
import { sincronizarPendientes } from "@/app/acciones-planeacion";
import { TemasDeUnidad } from "@/components/temas-curso";
import { reporteGrupo } from "@/lib/estadisticas";
import { datosProfesor } from "@/lib/sesion";
import { perfilActivo } from "@/lib/banderas";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { avanceRuta, entregasDeEtapa, rutaGrupo } from "@/lib/proyectos";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.profesor.curso.meta };
}

/**
 * Vista "Actividades" del curso (primer acceso de la franja izquierda). Un botón basculante arriba
 * a la derecha cambia entre las actividades del curso (línea de tiempo y actividades por unidad) y
 * las del proyecto (línea de tiempo del proyecto y actividades por entrega, con sus rúbricas).
 */
export default async function VistaCurso({ params, searchParams }: PageProps<"/profesor/grupos/[id]">) {
  const { id } = await params;
  const vista = vistaPedida((await searchParams).vista);
  // Planeaciones de antes de la línea de tiempo: sus actividades toman la fecha y el subtema (una vez).
  await sincronizarPendientes(id);
  const { db, profesor } = await datosProfesor();
  const { t, locale } = await textos();
  const c = t.profesor.comun;
  const tc = t.profesor.curso;
  const grupo = grupoDe(db, id);
  if (!grupo) notFound();
  const actividades = db.actividades.filter((a) => a.grupoId === id);
  const proyectos = (db.proyectos ?? []).filter((p) => p.grupoId === id);
  const tpc = t.marco.proyectoCurso;
  const alumnos = new Set(grupo.alumnos.map((a) => a.matricula)).size;
  const ahora = new Date();
  // Para el ícono de duplicar de cada actividad: títulos de este curso y los demás cursos activos.
  const titulos = actividades.map((a) => a.titulo);
  const otrosCursos = db.grupos.filter((g) => g.id !== id && !g.archivado).map((g) => ({ id: g.id, nombre: `${g.materia} · ${g.nombre}` }));
  // Línea de tiempo: unidades del temario del curso repartidas entre su inicio y su término.
  const hoy = ahoraEnMexico(ahora).fecha;
  const asignatura = asignaturaDelCurso(db, grupo);
  const linea = asignatura ? lineaTiempoCurso(asignatura.unidades.map((u) => u.nombre), grupo.inicio, grupo.fin, hoy) : null;
  const avanceTemario = asignatura && linea ? avanceGrupo(asignatura, grupo, db.actividades, db.entregas, db.tiempos ?? []) : null;

  // Renglón de una actividad (se usa en las secciones por unidad y por tipo).
  const fila = (a: (typeof actividades)[number]) => {
    const entregas = entregasDe(db, a.id);
    const rep = reporteGrupo(a, entregas, grupo.alumnos);
    return (
      <FilaActividad
        key={a.id}
        id={a.id}
        titulo={a.titulo}
        fecha={a.fechaAplicacion}
        resultadosDesde={a.resultadosDesde}
        envioDesde={a.envioDesde}
        envioHasta={a.envioHasta}
        paginas={a.paginas}
        entregas={{ n: rep.entregadas, total: grupo.alumnos.length }}
        cerrada={estadoEnvio(a, ahora) === "cerrado"}
        colorTipo={colorTipo(a.etiqueta, profesor.config?.coloresTipo)}
        arrastrable={Boolean(asignatura?.unidades.length)}
        promedio={rep.entregadas > 0 && conPuntaje(a) ? `${rep.promedio} / ${rep.escala}` : undefined}
        colorPromedio={colorCalificacion(rep.promedio, rep.escala)}
        recibidas={entregas.filter((e) => e.estado !== "sin_entregar").length}
        color={a.color}
        icono={iconoTipoActividad(a.etiqueta ?? "")}
        etiqueta={a.etiqueta}
        copiar={{
          grupoId: grupo.id,
          cursoActual: `${grupo.materia} · ${grupo.nombre}`,
          tituloCopia: tituloCopia(a.titulo, titulos, t.copiar.sufijo),
          cursos: otrosCursos,
        }}
      />
    );
  };
  // Con temario: actividades agrupadas por unidad (en orden) y las tarjetas de la línea son botones.
  const porUnidad = asignatura && asignatura.unidades.length > 0 && actividades.length > 0 ? agruparPorUnidad(asignatura, actividades) : null;
  const tu = t.marco.unidades;
  const tf = t.profesor.filaActividad;
  // Al entrar se ve solo la unidad vigente (la que se desarrolla hoy), si la hay.
  const vigente = porUnidad ? linea?.findIndex((u) => u.estado === "en_curso") : undefined;

  return (
    <SeleccionUnidades curso={grupo.id} activa={vigente !== undefined && vigente >= 0 ? vigente : undefined}>
      <Encabezado
        migas={[{ texto: c.panel, href: "/profesor" }]}
        rutaEtiqueta={c.ruta}
        titulo={`${grupo.materia} · ${grupo.nombre}`}
        subtitulo={`${formato(c.ciclo, { c: grupo.ciclo })} · ${formato(actividades.length === 1 ? c.actividad1 : c.actividadN, { n: actividades.length })} · ${formato(alumnos === 1 ? c.alumno1 : c.alumnoN, { n: alumnos })}`}
        acciones={<BasculanteVista base={`/profesor/grupos/${grupo.id}`} activa={vista} t={t} />}
      />
      {/* En el teléfono la franja izquierda va en el menú: aquí quedan a la mano los accesos del curso. */}
      <AccesosCursoMovil rol="profesor" grupoId={grupo.id} perfil={perfilActivo()}>
        <div className="grid grid-cols-2 gap-2">
          <BotonNuevaActividad className="col-span-2" curso={grupo.id}>
            {tc.nuevaActividad}
          </BotonNuevaActividad>
          <BotonLink variante="secundario" href={`/profesor/grupos/${grupo.id}/proyectos/nuevo`}>
            <span aria-hidden>🏆</span> {tpc.nuevo}
          </BotonLink>
          <DirectorioActividades grupoId={grupo.id} cursos={directorioActividades(db, profesor.id)} />
        </div>
      </AccesosCursoMovil>
      {vista === "proyecto" ? (
        <ActividadesProyecto
          vista="profesor"
          hoy={hoy}
          t={t}
          locale={locale}
          nuevo={`/profesor/grupos/${grupo.id}/proyectos/nuevo`}
          datos={proyectos.map((p) => {
            const pasos = rutaGrupo(p, grupo.alumnos, (db.evaluacionesProyecto ?? []).filter((e) => e.proyectoId === p.id));
            return {
              proyecto: p,
              avance: pasos.map((x) => x.avance),
              avanceTotal: avanceRuta(pasos),
              entregas: p.etapas.map((e) => {
                if (!e.conEvidencia) return { texto: tpc.sinEvidencia, listo: Boolean(e.cerradaEn) };
                const r = entregasDeEtapa(p, e, grupo.alumnos, db.entregasProyecto ?? []);
                return { texto: formato(tpc.entregas, { e: r.entregadas, n: r.total }), listo: r.total > 0 && r.entregadas === r.total };
              }),
              abrir: `/profesor/proyectos/${p.id}/modelo`,
              editar: `/profesor/proyectos/${p.id}/modelo`,
              planner: p.equipos.length ? `/profesor/proyectos/${p.id}/planner` : undefined,
              cerrar: true,
              rubrica: (etapa: string) => `/profesor/proyectos/${p.id}/rubrica?etapa=${etapa}`,
              // Evaluar: solo la rúbrica de la etapa con sus comentarios, equipo por equipo.
              accion: (etapa: string) => ({ texto: tpc.evaluar, href: `/profesor/proyectos/${p.id}/evaluar/${etapa}` }),
            };
          })}
        />
      ) : (
      <>
      {/* Primero, la línea de tiempo de las unidades del temario; debajo, las actividades por tipo. */}
      <LineaTiempoCurso
        grupoId={grupo.id}
        inicio={grupo.inicio}
        fin={grupo.fin}
        horario={grupo.horario}
        cadaSemanas={grupo.cadaSemanas}
        unidades={
          linea?.map((u) => ({
            ...u,
            icono: iconoUnidad(u.nombre, u.indice),
            avance: avanceTemario?.unidades[u.indice]?.avance ?? null,
          })) ?? null
        }
        transcurrido={avanceDelPeriodo(grupo.inicio, grupo.fin, hoy)}
        hoy={hoy}
        hayTemario={Boolean(asignatura?.unidades.length)}
        t={t}
        locale={locale}
        conteos={porUnidad ? asignatura!.unidades.map((_, i) => porUnidad[i]?.items.length ?? 0) : undefined}
      />
      {actividades.length === 0 ? (
        <Tarjeta className="text-sm text-slate-600">
          {tc.sinActividadesAntes}
          <strong>{tc.sinActividadesBoton}</strong>
          {tc.sinActividadesDespues}
        </Tarjeta>
      ) : porUnidad ? (
        <div className="space-y-3">
          <BarraUnidades nombres={asignatura!.unidades.map((u) => u.nombre)} />
          {/* Una sección plegable por unidad, en el orden del temario; dentro, las actividades por tipo. */}
          {porUnidad.map(({ indice, items }) => {
            const color = indice === null ? null : colorUnidad(indice);
            const tramo = indice === null ? undefined : linea?.[indice];
            const resumen = resumenActividadesGrupo(items, db.entregas, alumnos, ahora);
            const abierta = tramo?.estado === "en_curso" || items.some((a) => avanceActividadGrupo(a, db.entregas, alumnos, ahora) === "en_proceso");
            const porTema = indice === null ? null : agruparTemaSubtema(indice, asignatura!.unidades[indice].temas, items);
            return (
              <SeccionUnidad
                key={indice ?? "sin-unidad"}
                indice={indice}
                abierta={abierta}
                encabezado={
                  <ZonaSoltar unidad={indice ?? 0} className={`flex flex-1 flex-wrap items-center gap-x-3 gap-y-2 rounded-lg ${indice === null ? "pointer-events-none" : ""}`}>
                    <span
                      aria-hidden
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-semibold"
                      style={color ? { background: tramo?.estado === "pendiente" ? color.fondo : color.nodo, color: tramo?.estado === "pendiente" ? color.nodo : "#fff" } : { background: "#e2e8f0", color: "#475569" }}
                    >
                      {indice === null ? "–" : indice + 1}
                    </span>
                    <span className="min-w-0">
                      <h2 className="text-base font-semibold leading-snug text-slate-900">
                        {indice === null ? tu.sinUnidad : asignatura!.unidades[indice].nombre}
                      </h2>
                      {tramo && (
                        <span className="block text-xs text-slate-500">
                          {fechaLarga(tramo.desde, locale)} – {fechaLarga(tramo.hasta, locale)}
                        </span>
                      )}
                    </span>
                    {/* El resumen ya dice cuántas actividades hay; sin actividades basta el "0". */}
                    {items.length > 0 ? (
                      <ResumenCategoria resumen={resumen} t={t} />
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{formato(tu.actividadesN, { n: 0 })}</span>
                    )}
                  </ZonaSoltar>
                }
              >
                {items.length === 0 ? (
                  <p className="px-5 py-4 text-sm text-slate-500">{tu.vacia}</p>
                ) : (
                  <TemasDeUnidad unidad={indice ?? -1} porTema={porTema} items={items} fila={fila} textos={{ general: tf.temaGeneral, otras: tf.otrasUnidad, n: (n: number) => formato(n === 1 ? tu.actividades1 : tu.actividadesN, { n }) }} />
                )}
              </SeccionUnidad>
            );
          })}
        </div>
      ) : (
        // Sin temario: todas en orden de fecha, con el ícono de su tipo (sin agrupar por tipo).
        <div className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          <ul className="divide-y divide-slate-100">{porFecha(actividades).map(fila)}</ul>
        </div>
      )}
      </>
      )}
    </SeleccionUnidades>
  );
}

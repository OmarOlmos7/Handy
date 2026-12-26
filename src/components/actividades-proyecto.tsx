// Pestaña "Actividades proyecto" de la vista Actividades del curso (profesor y alumno). Por cada
// proyecto: su línea de tiempo con el mismo estilo que la del curso (barra del periodo con un tramo
// de color por etapa y la marca de hoy), con las etapas como cuadros unidos por flechas (la de hoy
// en rojo, parpadeando); debajo, las actividades de cada entrega (entregables) con el acceso a su
// rúbrica y a evaluar o entregar. La evaluación de cada etapa se hace desde aquí.
import Link from "next/link";
import type { Diccionario } from "@/lib/i18n/diccionario";
import { formato } from "@/lib/i18n/idiomas";
import { lineaTiempoProyecto, type EtapaEnTiempo } from "@/lib/linea-proyecto";
import { colorProgreso } from "@/lib/mapa-temario";
import { nivelesDe } from "@/lib/proyectos";
import type { EtapaProyecto, Proyecto } from "@/lib/tipos";
import { CerrarEtapa } from "./cerrar-etapa";
import { CuadrosEtapas, coloresEtapa } from "./cuadros-etapas";
import { ICONOS_ETAPA } from "./ruta-proyecto";
import { BarraEtapas, DetallesEtapa, SeleccionEtapas } from "./seleccion-etapas";
import { BotonLink, Tarjeta, fechaLarga } from "./ui";

export interface DatosProyectoCurso {
  proyecto: Proyecto;
  /** Avance de cada etapa (0 a 100), en el orden de las etapas: del grupo o del alumno. */
  avance: number[];
  avanceTotal: number;
  /** Texto de entregas de cada etapa ("3 de 5 entregas" o "Entregado") y si ya está completa. */
  entregas: { texto: string; listo: boolean }[];
  /** Entregables ya entregados (solo el alumno): ids por etapa. */
  entregados?: Record<string, string[]>;
  abrir: string;
  /** iEureka planner: el del equipo del alumno, o el de los equipos (profesor). */
  planner?: string;
  /** Profesor: vínculo para editar el proyecto (botón verde en lugar de "Abrir proyecto"). */
  editar?: string;
  /** Profesor del curso: puede cerrar (publicar) o reabrir cada etapa desde aquí. */
  cerrar?: boolean;
  /** Rúbrica de la etapa en otra página (profesor); sin ella, la rúbrica se muestra aquí (alumno). */
  rubrica?: (etapaId: string) => string;
  /** Acción principal de la etapa: evaluar (profesor) o entregar evidencia (alumno). */
  accion: (etapaId: string) => { texto: string; href: string } | null;
}

/** Colores de la etapa según su estado, como las unidades de la línea de tiempo del curso. */
const colores = (e: EtapaEnTiempo | undefined, i: number) => coloresEtapa(e?.estado, i);

export function ActividadesProyecto({
  datos,
  hoy,
  t,
  locale,
  nuevo,
  vista,
}: {
  datos: DatosProyectoCurso[];
  hoy: string;
  t: Diccionario;
  locale: string;
  /** Enlace para crear un proyecto (profesor). */
  nuevo?: string;
  vista: "profesor" | "alumno";
}) {
  const tp = t.marco.proyectoCurso;
  if (!datos.length) {
    return (
      <Tarjeta className="flex flex-col gap-3 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <span>{vista === "alumno" ? t.proyecto.alumno.sinProyectos : tp.sinProyectos}</span>
        {nuevo && <BotonLink href={nuevo}>+ {tp.nuevo}</BotonLink>}
      </Tarjeta>
    );
  }
  return (
    <div className="space-y-8">
      {datos.map((d, k) => (
        <UnProyecto key={d.proyecto.id} d={d} hoy={hoy} t={t} locale={locale} vista={vista} numero={datos.length > 1 ? formato(tp.nota, { n: k + 1, total: datos.length }) : undefined} />
      ))}
    </div>
  );
}

function UnProyecto({ d, hoy, t, locale, vista, numero }: { d: DatosProyectoCurso; hoy: string; t: Diccionario; locale: string; vista: "profesor" | "alumno"; numero?: string }) {
  const tp = t.marco.proyectoCurso;
  const tl = t.marco.lineaTiempo;
  const p = d.proyecto;
  const linea = lineaTiempoProyecto(p.etapas, hoy);
  const indiceHoy = linea?.etapas.find((e) => e.estado === "en_curso")?.indice;
  const enCursoHoy = indiceHoy === undefined ? undefined : p.etapas[indiceHoy]?.id;
  const corta = (iso: string) => fechaLarga(iso, locale);
  const textoAvance = vista === "alumno" ? tp.avanceAlumno : tp.avance;
  const estadoTexto = (e: EtapaEnTiempo | undefined) =>
    !e ? tl.pendiente : e.estado === "cerrada" ? tp.cerrada : e.estado === "cubierta" ? tp.cubierta : e.estado === "en_curso" ? tp.enCurso : tp.pendiente;

  return (
    // Las etapas abren como acordeón (una a la vez) y empiezan en la de hoy, si la hay.
    <SeleccionEtapas activa={enCursoHoy}>
      <section aria-labelledby={`proyecto-${p.id}`} className="space-y-4">
        {/* Línea de tiempo del proyecto, con la misma tarjeta que la del curso. */}
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
          <div className="mb-4 flex flex-wrap items-start gap-x-4 gap-y-2">
            <div className="min-w-0 basis-full sm:min-w-56 sm:basis-0 sm:flex-1">
              {numero && <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">{numero}</p>}
              <h2 id={`proyecto-${p.id}`} className="text-base font-semibold text-slate-900">
                🏆 {p.titulo}
              </h2>
              <p className="text-sm text-slate-500">
                {tp.titulo}
                {linea && ` · ${formato(tp.subtitulo, { inicio: corta(linea.inicio), fin: corta(linea.fin) })}`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full px-2.5 py-1 text-xs font-medium text-white" style={{ background: colorProgreso(d.avanceTotal) }}>
                {formato(textoAvance, { p: d.avanceTotal })}
              </span>
              {linea && (
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{formato(tl.transcurrido, { p: linea.transcurrido })}</span>
              )}
              {d.planner && (
                <BotonLink variante="secundario" href={d.planner} className="px-3 py-1.5">
                  📅 {t.planner.boton}
                </BotonLink>
              )}
              {d.editar ? (
                <BotonLink variante="verde" href={d.editar} className="px-3 py-1.5">
                  ✏️ {tp.editar}
                </BotonLink>
              ) : (
                <Link href={d.abrir} className="text-xs font-medium text-tinta-700 hover:underline">
                  {tp.abrir} →
                </Link>
              )}
            </div>
          </div>

          {!linea ? (
            <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">📅 {tp.sinFechas}</p>
          ) : (
            // Barra del periodo: un tramo por etapa, tan largo como lo que dura, y la marca de hoy.
            <div className="relative mt-8 mb-5">
              <div className="flex h-3 overflow-hidden rounded-full ring-1 ring-slate-200">
                {linea.etapas.map((e) => (
                  <span
                    key={e.indice}
                    title={`${p.etapas[e.indice].nombre} · ${corta(e.desde)} – ${corta(e.hasta)}`}
                    className="h-full border-r border-white last:border-r-0"
                    style={{ flexGrow: e.dias, flexBasis: 0, background: colores(e, e.indice).fondo }}
                  />
                ))}
              </div>
              {linea.transcurrido > 0 && linea.transcurrido < 100 && (
                <span className="absolute -top-6 flex -translate-x-1/2 flex-col items-center" style={{ left: `${linea.transcurrido}%` }}>
                  <span className="whitespace-nowrap rounded bg-slate-900 px-1.5 text-[10px] font-semibold text-white">{corta(hoy)}</span>
                  <span className="h-5 w-0.5 rounded bg-slate-900" />
                </span>
              )}
              <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                <span>{corta(linea.inicio)}</span>
                <span>{corta(linea.fin)}</span>
              </div>
            </div>
          )}

          {/* Etapas como cuadros de color unidos por flechas, con la misma imagen que las unidades. */}
          <CuadrosEtapas
            t={t}
            locale={locale}
            textoAvance={textoAvance}
            etapas={p.etapas.map((etapa, i) => ({
              id: etapa.id,
              nombre: etapa.nombre,
              icono: ICONOS_ETAPA[etapa.tipo](),
              tiempo: linea?.etapas[i],
              avance: d.avance[i] ?? 0,
              detalle: d.entregas[i]?.texto,
              detalleListo: d.entregas[i]?.listo,
              href: `#etapa-curso-${etapa.id}`,
            }))}
          />
        </div>

        {/* Actividades de cada entrega, una sección plegable por etapa (abierta la de hoy). */}
        <div className="space-y-3">
          <BarraEtapas titulo={tp.porEntrega} etapas={p.etapas.map((x) => ({ id: x.id, nombre: x.nombre }))} />
          {p.etapas.map((etapa, i) => (
            <SeccionEtapa key={etapa.id} etapa={etapa} i={i} e={linea?.etapas[i]} d={d} t={t} locale={locale} estado={estadoTexto(linea?.etapas[i])} />
          ))}
        </div>
      </section>
    </SeleccionEtapas>
  );
}

function SeccionEtapa({ etapa, i, e, d, t, locale, estado }: { etapa: EtapaProyecto; i: number; e?: EtapaEnTiempo; d: DatosProyectoCurso; t: Diccionario; locale: string; estado: string }) {
  const tp = t.marco.proyectoCurso;
  const { fondo, texto } = colores(e, i);
  const corta = (iso: string) => fechaLarga(iso, locale);
  const accion = d.accion(etapa.id);
  const entregados = d.entregados?.[etapa.id];
  const entregables = etapa.entregables ?? [];
  // Renglones: un entregable por renglón; sin entregables, la evidencia de la etapa en uno solo.
  const renglones = etapa.conEvidencia
    ? entregables.length
      ? entregables.map((x) => ({ id: x.id, nombre: x.nombre, descripcion: x.descripcion, listo: entregados?.includes(x.id) }))
      : [{ id: "", nombre: tp.evidencia, descripcion: etapa.instrucciones, listo: entregados?.includes("") }]
    : [{ id: "", nombre: tp.sinEvidencia, descripcion: etapa.instrucciones, listo: undefined }];
  return (
    <DetallesEtapa id={etapa.id} className="group scroll-mt-24 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3.5 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-slate-400 transition group-open:rotate-90">
          ▸
        </span>
        <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold" style={{ background: fondo, color: texto }}>
          {i + 1}
        </span>
        {/* En el teléfono el título ocupa el renglón y la etiqueta de entregas baja al siguiente. */}
        <span className="min-w-[min(100%,15rem)] flex-1">
          <span className="block text-base leading-snug font-semibold text-slate-900">{etapa.nombre}</span>
          <span className="block text-xs text-slate-500">
            {[t.proyecto.tipos[etapa.tipo], e ? `${corta(e.desde)} – ${corta(e.hasta)}` : undefined, formato(tp.peso, { p: etapa.peso }), estado].filter(Boolean).join(" · ")}
          </span>
        </span>
        <span className={`rounded-full px-2 py-0.5 text-xs ${d.entregas[i]?.listo ? "bg-acierto-suave text-acierto" : "bg-slate-100 text-slate-600"}`}>{d.entregas[i]?.texto}</span>
      </summary>
      <div className="border-t border-slate-100">
        <ul className="divide-y divide-slate-100">
          {renglones.map((r) => (
            <li key={r.id || "etapa"} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center">
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-medium text-slate-900">
                  <span aria-hidden>{etapa.conEvidencia ? "📎" : "🎙️"}</span>
                  {r.nombre}
                </span>
                {r.descripcion && <span className="mt-0.5 line-clamp-2 block text-xs text-slate-500">{r.descripcion}</span>}
              </span>
              {r.listo !== undefined && (
                <span className={`self-start rounded-full px-2 py-0.5 text-xs font-medium sm:self-center ${r.listo ? "bg-acierto-suave text-acierto" : "bg-white text-slate-500 ring-1 ring-slate-200"}`}>
                  {r.listo ? tp.entregado : tp.porEntregar}
                </span>
              )}
            </li>
          ))}
        </ul>
        {/* Accesos de la etapa: su rúbrica y evaluar (profesor) o entregar (alumno). */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
          {d.rubrica && (
            <BotonLink variante="secundario" href={d.rubrica(etapa.id)}>
              📋 {tp.rubrica}
            </BotonLink>
          )}
          {accion && <BotonLink href={accion.href}>{accion.texto} →</BotonLink>}
          {d.cerrar && (
            <span className="ml-auto">
              <CerrarEtapa proyectoId={d.proyecto.id} etapaId={etapa.id} cerrada={Boolean(etapa.cerradaEn)} />
            </span>
          )}
        </div>
        {!d.rubrica && <RubricaEnLinea etapa={etapa} t={t} />}
      </div>
    </DetallesEtapa>
  );
}

/** Rúbrica de la etapa para el alumno: elementos con su % y lo que se observa en cada nivel. */
function RubricaEnLinea({ etapa, t }: { etapa: EtapaProyecto; t: Diccionario }) {
  const tp = t.marco.proyectoCurso;
  const tn = t.proyecto.niveles;
  const niveles = nivelesDe(etapa, [tn.excelente, tn.bueno, tn.suficiente, tn.insuficiente]);
  return (
    <details className="group/r border-t border-slate-100">
      <summary className="cursor-pointer list-none px-5 py-3 text-sm font-medium text-tinta-700 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        📋 {tp.verRubrica}
      </summary>
      {etapa.criterios.length === 0 ? (
        <p className="px-5 pb-4 text-sm text-slate-500">{tp.sinCriterios}</p>
      ) : (
        <div className="overflow-x-auto px-5 pb-4">
          <table className="w-full min-w-[36rem] border-collapse text-left text-xs">
            <thead>
              <tr className="text-slate-500">
                <th className="border-b border-slate-200 py-2 pr-3 font-semibold">{tp.criterio}</th>
                <th className="border-b border-slate-200 py-2 pr-3 font-semibold">%</th>
                {niveles.map((nv) => (
                  <th key={nv.nombre} className="border-b border-slate-200 py-2 pr-3 font-semibold">
                    {nv.nombre} <span className="font-normal text-slate-400">({nv.min}–{nv.max})</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {etapa.criterios.map((c) => (
                <tr key={c.id} className="align-top">
                  <td className="border-b border-slate-100 py-2 pr-3">
                    <span className="font-medium text-slate-900">{c.nombre}</span>
                    {c.descripcion && <span className="block text-slate-500">{c.descripcion}</span>}
                  </td>
                  <td className="border-b border-slate-100 py-2 pr-3 font-semibold text-slate-700">{c.porcentaje}</td>
                  {niveles.map((nv, k) => (
                    <td key={nv.nombre} className="border-b border-slate-100 py-2 pr-3 text-slate-600">
                      {c.niveles[k] ?? ""}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}

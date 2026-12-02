// Pestaña "Actividades proyecto" de la vista Actividades del curso (profesor y alumno). Por cada
// proyecto: su línea de tiempo con el mismo estilo que la del curso (barra del periodo con un tramo
// de color por etapa y la marca de hoy), con las etapas como círculos unidos por flechas; debajo,
// las actividades de cada entrega (entregables) con el acceso a su rúbrica y a evaluar o entregar.
import Link from "next/link";
import type { Diccionario } from "@/lib/i18n/diccionario";
import { formato } from "@/lib/i18n/idiomas";
import { lineaTiempoProyecto, type EtapaEnTiempo } from "@/lib/linea-proyecto";
import { colorProgreso, colorUnidad } from "@/lib/mapa-temario";
import { nivelesDe } from "@/lib/proyectos";
import type { EtapaProyecto, Proyecto } from "@/lib/tipos";
import { AbrirAlAncla } from "./abrir-al-ancla";
import { CLASE_ANCHO_CUADRO, CLASE_COLUMNAS, clasesFlecha, estiloColumnas } from "./linea-tiempo-curso";
import { ICONOS_ETAPA, Paloma } from "./ruta-proyecto";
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
  /** Rúbrica de la etapa en otra página (profesor); sin ella, la rúbrica se muestra aquí (alumno). */
  rubrica?: (etapaId: string) => string;
  /** Acción principal de la etapa: evaluar (profesor) o entregar evidencia (alumno). */
  accion: (etapaId: string) => { texto: string; href: string } | null;
}

/** Colores de la etapa según su estado, como las unidades de la línea de tiempo del curso. */
function colores(e: EtapaEnTiempo | undefined, i: number) {
  const c = colorUnidad(i);
  const estado = e?.estado ?? "pendiente";
  const fondo = estado === "pendiente" ? c.fondo : estado === "en_curso" ? c.borde : c.nodo;
  return { c, fondo, texto: estado === "pendiente" ? c.nodo : "#ffffff" };
}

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
      <AbrirAlAncla prefijo="etapa-curso-" />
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
  const corta = (iso: string) => fechaLarga(iso, locale);
  const n = p.etapas.length;
  const textoAvance = vista === "alumno" ? tp.avanceAlumno : tp.avance;
  const estadoTexto = (e: EtapaEnTiempo | undefined) =>
    !e ? tl.pendiente : e.estado === "cerrada" ? tp.cerrada : e.estado === "cubierta" ? tp.cubierta : e.estado === "en_curso" ? tp.enCurso : tp.pendiente;

  return (
    <section aria-labelledby={`proyecto-${p.id}`} className="space-y-4">
      {/* Línea de tiempo del proyecto, con la misma tarjeta que la del curso. */}
      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
        <div className="mb-4 flex flex-wrap items-start gap-x-4 gap-y-1">
          <div className="min-w-0 flex-1">
            {numero && <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">{numero}</p>}
            <h2 id={`proyecto-${p.id}`} className="text-base font-semibold text-slate-900">
              🏆 {p.titulo}
            </h2>
            <p className="text-sm text-slate-500">
              {tp.titulo}
              {linea && ` · ${formato(tp.subtitulo, { inicio: corta(linea.inicio), fin: corta(linea.fin) })}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full px-2.5 py-1 text-xs font-medium text-white" style={{ background: colorProgreso(d.avanceTotal) }}>
              {formato(textoAvance, { p: d.avanceTotal })}
            </span>
            {linea && (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{formato(tl.transcurrido, { p: linea.transcurrido })}</span>
            )}
            <Link href={d.abrir} className="text-xs font-medium text-tinta-700 hover:underline">
              {tp.abrir} →
            </Link>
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

        {/* Etapas como círculos de color unidos por flechas, en renglones parejos como las unidades. */}
        <div className="@container">
          <ol className={`flex flex-wrap justify-center gap-x-7 gap-y-5 overflow-x-clip p-1 ${CLASE_COLUMNAS}`} style={estiloColumnas(n)}>
            {p.etapas.map((etapa, i) => {
              const e = linea?.etapas[i];
              const { fondo, texto } = colores(e, i);
              const enCurso = e?.estado === "en_curso";
              const avance = d.avance[i] ?? 0;
              const Icono = ICONOS_ETAPA[etapa.tipo];
              return (
                <li key={etapa.id} className={`relative ${CLASE_ANCHO_CUADRO}`}>
                  <a href={`#etapa-curso-${etapa.id}`} className="group flex flex-col items-center rounded-xl pb-1 text-center hover:bg-slate-50" title={`${formato(tp.etapa, { n: i + 1 })} · ${estadoTexto(e)}`}>
                    <span className="relative mt-3 block w-[min(6.5rem,100%)]">
                      {/* Círculo de la etapa: número grande y el ícono de su tipo. */}
                      <span
                        className={`flex aspect-square w-full flex-col items-center justify-center rounded-full shadow-sm transition group-hover:scale-[1.03] ${
                          enCurso ? "unidad-en-curso ring-2 ring-red-600 ring-offset-2" : "ring-1 ring-black/5"
                        }`}
                        style={{ background: fondo, color: texto }}
                      >
                        <span className="text-2xl leading-none font-semibold" aria-hidden>
                          {i + 1}
                        </span>
                        <span className="mt-0.5 [&_svg]:h-6 [&_svg]:w-6">{Icono()}</span>
                      </span>
                      {enCurso && (
                        <span className="absolute -top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-white px-1.5 py-0.5 text-[9px] font-bold whitespace-nowrap text-red-700 shadow-sm ring-1 ring-red-200">
                          <span className="luz-en-curso h-1.5 w-1.5 rounded-full bg-red-600" aria-hidden />
                          {tp.enCurso}
                        </span>
                      )}
                      {(e?.estado === "cerrada" || avance >= 100) && <Paloma className="absolute right-0 bottom-0 h-7 w-7" />}
                      {i < n - 1 && (
                        <svg viewBox="0 0 24 12" className={`absolute top-1/2 -right-[1.6rem] hidden h-3 w-6 -translate-y-1/2 text-slate-400 ${clasesFlecha(i, n)}`} aria-hidden>
                          <path d="M1 6h20M16 1.5 21 6l-5 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </span>
                    <span className="mt-2 line-clamp-2 px-1 text-xs leading-tight font-semibold text-slate-900">
                      <span className="sr-only">{formato(tp.etapa, { n: i + 1 })}: </span>
                      {etapa.nombre}
                    </span>
                    {e && (
                      <span className="text-[10px] leading-tight text-slate-500">
                        {corta(e.desde)} – {corta(e.hasta)}
                      </span>
                    )}
                    <span className={`text-[10px] font-medium ${d.entregas[i]?.listo ? "text-acierto" : "text-tinta-700"}`}>{d.entregas[i]?.texto}</span>
                    <span className="mt-1 block w-[min(6.5rem,100%)]" title={formato(textoAvance, { p: avance })}>
                      <span className="block h-1 overflow-hidden rounded-full bg-slate-100">
                        <span className="block h-full rounded-full" style={{ width: `${avance}%`, background: colorProgreso(avance) }} />
                      </span>
                      <span className="mt-0.5 block text-[10px] text-slate-500">{avance} %</span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Actividades de cada entrega, una sección plegable por etapa (abierta la de hoy). */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className="text-base font-semibold text-slate-800">{tp.porEntrega}</h3>
          <p className="text-sm text-slate-500">{tp.pista}</p>
        </div>
        {p.etapas.map((etapa, i) => (
          <SeccionEtapa key={etapa.id} etapa={etapa} i={i} e={linea?.etapas[i]} d={d} t={t} locale={locale} estado={estadoTexto(linea?.etapas[i])} />
        ))}
      </div>
    </section>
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
    <details id={`etapa-curso-${etapa.id}`} open={e?.estado === "en_curso"} className="group scroll-mt-24 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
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
        </div>
        {!d.rubrica && <RubricaEnLinea etapa={etapa} t={t} />}
      </div>
    </details>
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

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CompaneroDelAlumno } from "@/components/companero-servidor";
import { BasculanteAutoestudio, ResumenAutoestudioTexto, VistaAutoasignadas } from "@/components/tabla-autoestudio";
import { Encabezado } from "@/components/ui";
import Link from "next/link";
import { leer } from "@/lib/almacen";
import { asignaturaDelCurso } from "@/lib/asignaturas";
import { vistaAutoestudio } from "@/lib/autoestudio-vistas";
import { formato } from "@/lib/i18n/idiomas";
import { textos } from "@/lib/i18n/servidor";
import { alumnoActual } from "@/lib/sesion";
import { esTipoAutoactividad } from "@/lib/autoestudio";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.autoestudio.tabla.titulo };
}

/** Tabla de las actividades que el alumno se asignó en un curso. */
export default async function AutoestudioAlumno({ params, searchParams }: PageProps<"/alumno/cursos/[id]/autoestudio">) {
  const { id } = await params;
  // Desde "Mis actividades" (?nueva=1) o una recomendación (?tema=…&tipo=…), el alta abre lista.
  const sp = await searchParams;
  const temaInicial = typeof sp.tema === "string" ? sp.tema.slice(0, 120) : undefined;
  const tipoInicial = esTipoAutoactividad(sp.tipo) ? sp.tipo : undefined;
  const nueva = sp.nueva === "1" || Boolean(temaInicial);
  // Basculante: por tipo (omisión), por unidad, pendientes o todas.
  const vista = vistaAutoestudio(sp.ver);
  const alumno = await alumnoActual();
  if (!alumno) redirect("/alumno");
  const curso = alumno.cursos.find((c) => c.grupo.id === id);
  if (!curso) notFound();
  const { grupo } = curso;
  const { t, locale } = await textos();
  const tt = t.autoestudio.tabla;
  const db = await leer();
  const lista = (db.autoactividades ?? []).filter((a) => a.alumnoId === alumno.id && a.grupoId === grupo.id);
  const unidades = asignaturaDelCurso(db, grupo)?.unidades ?? null;
  const base = `/alumno/cursos/${grupo.id}/autoestudio`;
  const hrefNueva = `${base}?nueva=1${vista === "tipo" ? "" : `&ver=${vista}`}#estudiar`;
  return (
    <>
      <Encabezado
        migas={[
          { texto: t.alumno.panel.titulo, href: "/alumno" },
          { texto: `${grupo.materia} · ${grupo.nombre}`, href: `/alumno/cursos/${grupo.id}` },
        ]}
        rutaEtiqueta={t.profesor.comun.ruta}
        titulo={tt.titulo}
        subtitulo={<ResumenAutoestudioTexto lista={lista} grupoId={grupo.id} matricula={curso.alumno.matricula} t={t} />}
        acciones={
          // Abre el alta de autoestudio (formulario de Pascal) en esta misma página.
          <Link
            href={hrefNueva}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold whitespace-nowrap text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <span aria-hidden>✨</span>
            {tt.crear}
            <span aria-hidden className="text-base leading-none">+</span>
          </Link>
        }
      />
      {/* Las autoasignadas por tipo a la izquierda; Pascal a la derecha (arriba en el teléfono). */}
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start xl:gap-6">
        <aside id="estudiar" className="mb-6 scroll-mt-4 xl:col-start-2 xl:row-start-1 xl:mb-0">
          <CompaneroDelAlumno
            key={`${temaInicial ?? ""}|${tipoInicial ?? ""}|${nueva}`}
            db={db}
            alumno={alumno}
            grupoId={grupo.id}
            anclada="autoestudio"
            temaInicial={temaInicial}
            tipoInicial={tipoInicial}
            abrirFormulario={nueva}
          />
        </aside>
        <div className="min-w-0 xl:col-start-1 xl:row-start-1">
          {(grupo.pesoAutoestudio ?? 0) > 0 && <p className="mb-3 rounded-lg bg-tinta-50 px-4 py-2 text-sm text-tinta-900">{formato(tt.peso, { n: grupo.pesoAutoestudio! })}</p>}
          <div className="mb-3">
            <BasculanteAutoestudio base={base} activa={vista} t={t} />
          </div>
          <VistaAutoasignadas lista={lista} vista={vista} unidades={unidades} t={t} locale={locale} />
        </div>
      </div>
    </>
  );
}

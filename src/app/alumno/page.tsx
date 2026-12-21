import type { Metadata } from "next";
import Link from "next/link";
import { formato } from "@/lib/i18n/idiomas";
import { AgendaHoyProximas } from "@/components/actividades-hoy";
import { CompaneroDelAlumno } from "@/components/companero-servidor";
import { InstalarApp } from "@/components/instalar-app";
import { BotonLink, Encabezado } from "@/components/ui";
import { TarjetaCursoAlumno } from "@/components/tarjeta-curso-alumno";
import { Corredera } from "@/components/corredera";
import { IconoPerfilTrio } from "@/components/iconos";
import { sinLeerAlumno } from "@/lib/avisos";
import { hoyAlumno, proximosDias } from "@/lib/agenda-hoy";
import { ahoraEnMexico, resumenAsesorias } from "@/lib/asesorias";
import { textoPeriodo } from "@/lib/asesorias-vista";
import { agruparPorColor } from "@/lib/colores";
import { actividadesVisibles, resumenCursoAlumno } from "@/lib/portal-alumno";
import { FormIngresoAlumno, FormRegistroAlumno } from "@/components/formularios-alumno";
import { SelectorPerfil } from "@/components/selector-perfil";
import { leer } from "@/lib/almacen";
import { perfilActivo } from "@/lib/banderas";
import { textosInstalar } from "@/lib/i18n/cuenta";
import { textos } from "@/lib/i18n/servidor";
import { alumnoActual } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.alumno.panel.titulo };
}

export default async function PanelAlumno({ searchParams }: PageProps<"/alumno">) {
  const alumno = await alumnoActual();
  const { t, locale } = await textos();
  const tp = t.alumno.panel;
  if (!alumno) {
    const { error, crear } = await searchParams;
    const creando = crear === "1";
    return (
      <div className="mx-auto max-w-md">
        <Encabezado
          titulo={tp.titulo}
          subtitulo={creando ? tp.subtituloCrear : tp.subtituloEntrar}
        />
        <SelectorPerfil actual="alumno" hrefProfesor="/ingresar" hrefAlumno="/alumno" t={t} />
        {creando ? (
          <FormRegistroAlumno t={t} error={typeof error === "string" ? error : undefined} />
        ) : (
          <FormIngresoAlumno t={t} error={typeof error === "string" ? error : undefined} />
        )}
        <InstalarApp textos={textosInstalar(t)} />
        <p className="mt-4 text-sm text-slate-500">{tp.comoEntregar}</p>
      </div>
    );
  }

  const db = await leer();
  const ahora = new Date();
  const cuenta = db.cuentasAlumno.find((c) => c.id === alumno.id);
  const tl = t.licencias.alumno;
  const ta = t.archivados;
  const todas = alumno.cursos.map(({ grupo, alumno: enCurso }) => ({
    grupo,
    // El color que eligió el alumno; si no eligió, el que puso el profesor.
    color: cuenta?.colores?.[grupo.id] ?? grupo.color,
    resumen: resumenCursoAlumno(grupo, db.actividades, db.entregas, enCurso.matricula, ahora),
    avisos: sinLeerAlumno(db.avisos ?? [], grupo.id, enCurso.matricula),
    asesorias: resumenAsesorias(db.asesorias ?? [], grupo, enCurso.matricula, ahora),
  }));
  // Los que el alumno archivó salen de la vista principal y van a la sección plegable de abajo.
  const archivados = cuenta?.archivados ?? {};
  const tarjetas = todas.filter((x) => !archivados[x.grupo.id]);
  const tarjetasArchivadas = todas.filter((x) => archivados[x.grupo.id]);
  // "Actividades de hoy" de los cursos que no archivó: clases, asesorías y cierres de entrega.
  const activos = alumno.cursos.filter(({ grupo }) => !archivados[grupo.id]);
  const datosAgenda = {
    cursos: activos.map(({ grupo, alumno: enCurso }) => ({ grupo, matricula: enCurso.matricula, agenda: (db.agendas ?? []).find((a) => a.profesorId === grupo.profesorId) })),
    asesorias: db.asesorias ?? [],
    actividades: activos.flatMap(({ grupo }) => actividadesVisibles(db.actividades, grupo.id, ahora)),
    ahora,
  };
  const hoy = hoyAlumno(datosAgenda);
  // "Actividades próximas": lo de los siguientes 3 días, cada uno con su día/mes.
  const proximas = proximosDias(ahoraEnMexico(ahora).fecha, (fecha) => hoyAlumno({ ...datosAgenda, fecha }));
  return (
    <>
      <Encabezado titulo={tp.titulo} />
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start xl:gap-6">
      {/* A la derecha (arriba en el teléfono), lo que toca hoy y, debajo, la tarjeta de Pascal. */}
      <aside data-guia="hoy" className="mb-6 space-y-4 xl:col-start-2 xl:row-start-1 xl:mb-0">
        <AgendaHoyProximas hoy={hoy} proximas={proximas} t={t} agendaHref="/alumno/calendario" />
        <CompaneroDelAlumno db={db} alumno={alumno} anclada="inicio" />
      </aside>
      <div data-guia="cursos" className="min-w-0 xl:col-start-1 xl:row-start-1">
      {alumno.porActivar.length > 0 && (
        <section className="mb-6 rounded-xl border border-aviso/30 bg-aviso-suave p-5" aria-labelledby="por-activar">
          <h2 id="por-activar" className="font-semibold text-slate-900">
            {tl.porActivarTitulo}
          </h2>
          <p className="mt-1 text-sm text-slate-700">{tl.porActivarTexto}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {alumno.porActivar.map(({ grupo }) => (
              <li key={grupo.id}>
                <BotonLink href={`/alumno/licencias?codigo=${encodeURIComponent(grupo.codigo ?? "")}`}>
                  {tl.activar}: {grupo.materia} · {grupo.nombre}
                </BotonLink>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="mb-6 flex flex-wrap gap-2 text-sm">
        <span data-guia="unirme" className="inline-flex">
          <BotonLink href="/alumno/licencias" variante="secundario">
            {tl.unirme}
          </BotonLink>
        </span>
        {/* Resultado general del perfil de aprendizaje de cada curso. */}
        {perfilActivo() && tarjetas.length > 0 && (
          <BotonLink href="/alumno/perfil" variante="secundario">
            <IconoPerfilTrio /> {t.tableroAlumno.perfil.boton}
          </BotonLink>
        )}
      </p>
      {tarjetas.length === 0 && tarjetasArchivadas.length === 0 ? (
        <p className="rounded-xl bg-white px-5 py-4 text-sm text-slate-500 shadow-sm ring-1 ring-slate-200">{tp.sinActividades}</p>
      ) : (
        <>
          <div className="space-y-6">
            {agruparPorColor(tarjetas).map(({ color, items }, _i, todos) => (
              <section key={color?.clave ?? "sin-color"}>
                {/* Con un solo grupo sin color no hace falta encabezado. */}
                {(todos.length > 1 || color) && (
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-600">
                    <span className={`h-3 w-3 rounded-full ${color ? color.punto : "border-2 border-dashed border-slate-400"}`} />
                    {color ? t.profesor.comun.nombresColores[color.clave as keyof typeof t.profesor.comun.nombresColores] : t.profesor.comun.sinColor}
                  </h3>
                )}
                {/* Cada grupo de color es una corredera de tarjetas que se desliza con el dedo (flechas en la computadora). */}
                <Corredera etiqueta={color ? t.profesor.comun.nombresColores[color.clave as keyof typeof t.profesor.comun.nombresColores] : t.profesor.comun.sinColor} separacion="gap-4 !pb-10" className="-mb-7" claseItem="w-[82vw] max-w-[20rem] sm:w-[18.5rem] [&>*]:w-full">
                  {items.map(({ grupo, color: c, resumen, avisos, asesorias }) => (
                    <TarjetaCursoAlumno
                      key={grupo.id}
                      id={grupo.id}
                      materia={grupo.materia}
                      nombre={grupo.nombre}
                      color={c}
                      imagen={grupo.imagen}
                      porEntregar={resumen.porEntregar}
                      avisosSinLeer={avisos}
                      periodo={textoPeriodo(t.asesorias, grupo.inicio, grupo.fin, locale)}
                      asesorias={asesorias}
                    />
                  ))}
                </Corredera>
              </section>
            ))}
          </div>
          {tarjetasArchivadas.length > 0 && (
            <p className="mt-6 text-sm">
              {/* Los archivados se ven y se restauran en Ajustes (engrane). */}
              <Link href="/alumno/configuracion#archivados" className="inline-flex items-center gap-1.5 text-slate-500 hover:text-tinta-700 hover:underline">
                🗄️ {tarjetasArchivadas.length === 1 ? ta.verArchivados1 : formato(ta.verArchivadosN, { n: tarjetasArchivadas.length })} →
              </Link>
            </p>
          )}
        </>
      )}
      </div>
      </div>
    </>
  );
}

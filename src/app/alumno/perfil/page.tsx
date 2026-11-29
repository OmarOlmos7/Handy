import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { EtapasLogro } from "@/components/etapas-logro";
import { ChipSolo } from "@/components/solo";
import { tarjetaTablero } from "@/components/tablero-perfil";
import { BotonLink, Encabezado, Tarjeta } from "@/components/ui";
import { leer } from "@/lib/almacen";
import { perfilActivo } from "@/lib/banderas";
import { textos } from "@/lib/i18n/servidor";
import { tieneConsentimiento } from "@/lib/perfil/consentimiento";
import { reporteAlumno } from "@/lib/perfil/tablero";
import { alumnoActual } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.tableroAlumno.perfil.titulo };
}

/**
 * Perfil de aprendizaje general del alumno (desde el tablero de cursos): solo el resultado general de
 * cada curso (nivel SOLO, calificación y logro por atributo CREAR). El detalle está en cada curso.
 */
export default async function PerfilGeneral() {
  const alumno = await alumnoActual();
  if (!alumno) redirect("/alumno");
  if (!perfilActivo()) notFound();
  const { t } = await textos();
  const tp = t.perfil;
  const tg = t.tableroAlumno.perfil;
  const db = await leer();
  const consentimiento = tieneConsentimiento(db.consentimientosPerfil, alumno.id);
  const archivados = db.cuentasAlumno.find((c) => c.id === alumno.id)?.archivados ?? {};
  const cursos = alumno.cursos
    .filter(({ grupo }) => !archivados[grupo.id])
    .map(({ grupo }) => ({ grupo, reporte: reporteAlumno(db.intentosPerfil ?? [], alumno.id, grupo.id) }));

  return (
    <>
      <Encabezado migas={[{ texto: t.alumno.panel.titulo, href: "/alumno" }]} rutaEtiqueta={t.profesor.comun.ruta} titulo={`🧭 ${tg.titulo}`} subtitulo={tg.subtitulo} />
      {cursos.length === 0 ? (
        <Tarjeta className="text-sm text-slate-600">{tg.sinCursos}</Tarjeta>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {cursos.map(({ grupo, reporte }) => {
            const base = `/alumno/cursos/${grupo.id}/perfil`;
            const conDatos = consentimiento && reporte.intentos > 0;
            return (
              <section key={grupo.id} className={tarjetaTablero}>
                <h2 className="text-base font-semibold text-slate-900">
                  {grupo.materia} · {grupo.nombre}
                </h2>
                {!conDatos ? (
                  <>
                    <p className="mt-2 text-sm text-slate-600">{consentimiento ? tg.sinDatos : tg.sinConsentimiento}</p>
                    <BotonLink className="mt-3" variante="secundario" href={base}>
                      {tg.irPerfil}
                    </BotonLink>
                  </>
                ) : (
                  <>
                    <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
                      <div className="col-span-2 rounded-xl bg-slate-50 px-3 py-2 sm:col-span-1">
                        <dt className="text-xs text-slate-500">{tg.nivel}</dt>
                        <dd className="mt-1">
                          <ChipSolo nivel={reporte.nivel} abreviatura={tp.solo.abreviaturas[reporte.nivel]} nombre={tp.crear.solo[reporte.nivel]} />
                        </dd>
                      </div>
                      <div className="rounded-xl bg-slate-50 px-3 py-2">
                        <dt className="text-xs text-slate-500">{tg.calificacion}</dt>
                        <dd className="mt-0.5 text-xl font-semibold text-slate-900 tabular-nums">{reporte.calificacion ?? "—"}</dd>
                      </div>
                      <div className="rounded-xl bg-slate-50 px-3 py-2">
                        <dt className="text-xs text-slate-500">{tg.actividades}</dt>
                        <dd className="mt-0.5 text-xl font-semibold text-slate-900 tabular-nums">{reporte.actividades}</dd>
                      </div>
                    </dl>
                    <h3 className="mt-4 mb-2 text-sm font-semibold text-slate-700">{tg.etapas}</h3>
                    <EtapasLogro porEtapa={reporte.porEtapa} nombres={tp.crear.etapas} sinDatos={tp.seguimiento.sinDatosEtapa} compacto unaColumna />
                    <BotonLink className="mt-4" variante="secundario" href={`${base}/tablero`}>
                      {tg.verReporte} →
                    </BotonLink>
                  </>
                )}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

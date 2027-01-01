// Perfil de aprendizaje de un alumno en un curso, en una sola página y dos columnas (pedido de Omar,
// 2026-12-03): a la izquierda "Mi perfil de aprendizaje" (desempeño SOLO, atributos CREAR, reporte de
// actividades y resumen por unidad) y a la derecha "Más de mi perfil" (números, frecuencia,
// calificaciones, autodiagnóstico y recomendaciones). Lo comparten el alumno y su profesor; los
// números vienen de src/lib/perfil y aquí solo se acomodan.
import type { ReactNode } from "react";
import { DesempenoSolo, type FilaActividadPerfil, type FilaUnidadPerfil, ReporteActividades, ResumenUnidades } from "@/components/reporte-perfil";
import { PerfilEtapasCrear, TableroAlumno } from "@/components/tablero-perfil";
import { fechaLarga } from "@/components/ui";
import { asignaturaDelCurso } from "@/lib/asignaturas";
import { PRECISION_PREDETERMINADA, creditosPorPagina } from "@/lib/configuracion";
import { textos } from "@/lib/i18n/servidor";
import { ETAPAS_CREAR, type NivelSolo, modeloDelCurso } from "@/lib/perfil/crear";
import { esNivelSolo, nivelQueExige, progresionSolo, tableroSolo, ultimosIntentos } from "@/lib/perfil/solo";
import { ejeTiempo } from "@/lib/perfil/eje-tiempo";
import { porUnidad, reporteAlumno } from "@/lib/perfil/tablero";
import type { AplicacionStroop, BaseDeDatos, EtapaCrear, Grupo } from "@/lib/tipos";

/** ¿Hay intentos para armar el reporte? (si no, cada vista muestra su aviso). */
export function hayIntentosPerfil(db: Pick<BaseDeDatos, "intentosPerfil">, alumnoId: string, grupoId: string): boolean {
  return (db.intentosPerfil ?? []).some((x) => x.alumnoId === alumnoId && x.grupoId === grupoId);
}

export async function PerfilUnaPagina({
  db,
  grupo,
  alumnoId,
  vista,
  matricula,
  stroop,
  accionActividades,
}: {
  /** Base completa (el profesor no trae el perfil de sus alumnos en sus datos). */
  db: BaseDeDatos;
  grupo: Grupo;
  alumnoId: string;
  vista: "alumno" | "profesor";
  /** Solo en la vista del profesor (pide la ruta de mejora de ese alumno). */
  matricula?: string;
  stroop: { inicio?: AplicacionStroop; fin?: AplicacionStroop };
  /** Botón junto al reporte de actividades (el alumno: casos equivalentes e historial). */
  accionActividades?: ReactNode;
}) {
  const { t, locale } = await textos();
  const tp = t.perfil;
  const nombres = tp.crear.solo;
  const fecha = (iso: string) => fechaLarga(iso.slice(0, 10), locale);
  const asignatura = asignaturaDelCurso(db, grupo);
  const conTemario = asignatura && asignatura.unidades.length > 0 ? asignatura : undefined;
  const unidadesTemario = conTemario?.unidades.map((u) => u.nombre) ?? [];
  const intentos = (db.intentosPerfil ?? []).filter((x) => x.alumnoId === alumnoId && x.grupoId === grupo.id);
  const actividades = db.actividades.filter((a) => a.grupoId === grupo.id);
  const titulos = new Map(actividades.map((a) => [a.id, a.titulo]));
  const valoracion = (db.valoraciones ?? []).find((v) => v.alumnoId === alumnoId && v.grupoId === grupo.id);
  const reporte = reporteAlumno(intentos, alumnoId, grupo.id);
  const solo = tableroSolo(intentos, [alumnoId], grupo.id, actividades, unidadesTemario);
  const yo = solo.estudiantes[0];
  const unidades = conTemario ? porUnidad(intentos, actividades, unidadesTemario, valoracion) : null;
  const modelo = modeloDelCurso(db.modelosCrear, grupo);
  const ruta = (db.rutasMejora ?? []).find((r) => r.alumnoId === alumnoId && r.grupoId === grupo.id);

  // Eje de tiempo del inicio del curso a hoy, con cuatro marcas de fecha (Progresión SOLO y Evolución).
  const fechaCorta = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "America/Mexico_City" });
  const eje = ejeTiempo(
    intentos.map((x) => x.fecha),
    (t) => fechaCorta.format(new Date(t)),
    grupo.inicio,
  );
  const progresion = progresionSolo(intentos).map((p) => ({ nivel: p.nivel, fecha: p.fecha, titulo: `${titulos.get(p.actividadId) ?? ""} · ${fecha(p.fecha)}: ${nombres[p.nivel]}` }));
  const filasActividades: FilaActividadPerfil[] = ultimosIntentos(intentos)
    .map((x) => ({ x, a: actividades.find((a) => a.id === x.actividadId) }))
    .sort((p, q) => (p.a?.fechaAplicacion ?? p.x.fecha).localeCompare(q.a?.fechaAplicacion ?? q.x.fecha))
    .map(({ x, a }) => ({
      actividadId: x.actividadId,
      titulo: a?.titulo ?? "—",
      unidad: a?.temario?.unidad,
      calificacion: x.calificacion,
      intentos: x.numero,
      exige: a ? nivelQueExige(a) : undefined,
      nivel: esNivelSolo(x.nivel) ? (x.nivel as NivelSolo) : undefined,
      porEtapa: x.porEtapa,
    }));
  const filasUnidades: FilaUnidadPerfil[] | null = unidades
    ? unidades.map((u, i) => ({ unidad: u.unidad, nivel: yo?.unidades[i], calificacion: u.calificacion, actividades: u.actividades, porEtapa: u.porEtapa }))
    : null;

  const propsTablero = {
    vista,
    complemento: true as const,
    grupoId: grupo.id,
    matricula,
    reporte,
    unidades,
    stroop,
    evidencias: Object.fromEntries(ETAPAS_CREAR.map((e) => [e, modelo.etapas[e].evidencias])) as Record<EtapaCrear, string>,
    titulos,
    ruta,
    costoRuta: creditosPorPagina(PRECISION_PREDETERMINADA),
    solo,
    eje,
  };
  const rotulo = "px-1 text-xs font-semibold tracking-wide text-slate-500 uppercase";
  return (
    // Dos columnas en pantallas anchas; en el teléfono y la tableta, una debajo de la otra.
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <div className="min-w-0 space-y-4">
        <h2 className={rotulo}>{tp.reporte.dosColumnas.perfil}</h2>
        <DesempenoSolo nivel={yo?.curso} progresion={progresion} eje={eje} />
        <PerfilEtapasCrear reporte={reporte} titulo={tp.reporte.crear.titulo} subtitulo={tp.reporte.crear.subtitulo} infografia />
        <ReporteActividades filas={filasActividades} accion={accionActividades} />
        <ResumenUnidades filas={filasUnidades} />
      </div>
      <div className="min-w-0 space-y-4">
        <h2 className={rotulo}>{tp.reporte.dosColumnas.mas}</h2>
        <TableroAlumno parte="sinMejora" {...propsTablero} />
      </div>
      {/* Ruta de mejora (con las recomendaciones por etapa) a todo el ancho (pedido de Omar, 2026-12-04). */}
      <div className="min-w-0 xl:col-span-2">
        <TableroAlumno parte="mejora" {...propsTablero} />
      </div>
    </div>
  );
}

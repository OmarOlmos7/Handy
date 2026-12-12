import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PerfilUnaPagina, hayIntentosPerfil } from "@/components/perfil-una-pagina";
import { tarjetaTablero } from "@/components/tablero-perfil";
import { Encabezado } from "@/components/ui";
import { grupoDe, leer } from "@/lib/almacen";
import { asignaturaDelCurso } from "@/lib/asignaturas";
import { perfilActivo } from "@/lib/banderas";
import { textos } from "@/lib/i18n/servidor";
import { datosPerfilGrupo, filasDiagnostico } from "@/lib/perfil/diagnostico-inicial";
import { datosProfesor } from "@/lib/sesion";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.perfil.tablero.tituloProfesor };
}

/**
 * Perfil de aprendizaje de un alumno para su profesor: los mismos tableros que ve el alumno ("Mi
 * perfil de aprendizaje" y "Más de mi perfil") en dos columnas y una sola página, más la prueba de
 * Stroop. Solo con el consentimiento vigente del alumno.
 */
export default async function TableroAlumnoProfesor({ params }: PageProps<"/profesor/grupos/[id]/perfil/alumnos/[matricula]">) {
  const { id, matricula: param } = await params;
  const { db } = await datosProfesor();
  if (!perfilActivo()) notFound();
  const grupo = grupoDe(db, id);
  if (!grupo) notFound();
  const matricula = decodeURIComponent(param);
  const { t } = await textos();
  const tp = t.perfil;
  const tt = tp.tablero;
  const asignatura = asignaturaDelCurso(db, grupo);
  const conTemario = asignatura && asignatura.unidades.length > 0 ? asignatura : undefined;
  // Las cuentas y el perfil de los alumnos no vienen en los datos del profesor: se toman de la base
  // completa, pero solo de este alumno de este curso.
  const completa = await leer();
  const fila = filasDiagnostico(datosPerfilGrupo(completa, grupo), grupo, conTemario?.id, new Date()).find((f) => f.matricula === matricula);
  if (!fila) notFound();
  const con = Boolean(fila.alumnoId && fila.diagnostico?.consentimiento);

  return (
    <>
      <Encabezado
        migas={[
          { texto: t.profesor.comun.panel, href: "/profesor" },
          { texto: `${grupo.materia} · ${grupo.nombre}`, href: `/profesor/grupos/${grupo.id}` },
          { texto: tp.profesor.titulo, href: `/profesor/grupos/${grupo.id}/perfil` },
        ]}
        rutaEtiqueta={t.profesor.comun.ruta}
        titulo={fila.nombre}
        subtitulo={`${tt.tituloProfesor} · ${fila.matricula}. ${tt.subtituloProfesor}`}
      />
      {!con ? (
        <p className={`${tarjetaTablero} text-sm text-slate-700`}>{fila.alumnoId ? tp.profesor.sinConsentimiento : tp.profesor.sinCuenta}</p>
      ) : !hayIntentosPerfil(completa, fila.alumnoId!, grupo.id) ? (
        <p className={`${tarjetaTablero} text-sm text-slate-700`}>{tt.sinDatos}</p>
      ) : (
        // Los mismos tableros que ve el alumno, en dos columnas y una sola página.
        <PerfilUnaPagina db={{ ...completa, actividades: db.actividades, modelosCrear: db.modelosCrear }} grupo={grupo} alumnoId={fila.alumnoId!} vista="profesor" matricula={fila.matricula} stroop={fila.diagnostico!.stroop} />
      )}
    </>
  );
}

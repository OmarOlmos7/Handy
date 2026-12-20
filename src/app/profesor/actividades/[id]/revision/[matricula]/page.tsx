import { notFound } from "next/navigation";
import { RevisionAlumno } from "@/components/revision-alumno";
import { Encabezado } from "@/components/ui";
import { actividadDe, entregasDe, grupoDe } from "@/lib/almacen";
import { datosProfesor } from "@/lib/sesion";
import { textos } from "@/lib/i18n/servidor";
import { formato } from "@/lib/i18n/idiomas";
import { actividadDeVersion } from "@/lib/versiones";
import { ReevaluarEntrega } from "@/components/reevaluar-entrega";
import { INFO_MOTOR, creditosPorPagina, esPrecision, precisionEvaluacion, puntosSuperiores, sumarCreditos } from "@/lib/configuracion";
import { creditosPlataforma, esPlataforma } from "@/lib/plataforma";
import { evaluandoAhora } from "@/lib/evaluacion";
import type { PrecisionIA } from "@/lib/tipos";

export default async function Revision({ params }: PageProps<"/profesor/actividades/[id]/revision/[matricula]">) {
  const { id, matricula } = await params;
  const { db, profesor } = await datosProfesor();
  const actividad = actividadDe(db, id);
  if (!actividad) notFound();
  const grupo = grupoDe(db, actividad.grupoId)!;
  const evaluadas = entregasDe(db, id).filter((e) => e.resultados.length > 0);
  const i = evaluadas.findIndex((e) => e.matricula === matricula);
  if (i < 0) notFound();
  const entrega = evaluadas[i];
  const alumno = grupo.alumnos.find((a) => a.matricula === matricula)!;
  const siguiente = evaluadas[i + 1];
  const { t, locale } = await textos();
  // Re-evaluar solo esta entrega con un modelo superior al que la evaluó (si aún tiene sus fotos o respuestas).
  const usado: PrecisionIA = esPrecision(entrega.modeloEvaluacion) ? entrega.modeloEvaluacion : precisionEvaluacion(actividad, profesor.config);
  const nombreModelo = (p: PrecisionIA) => `${INFO_MOTOR[p.motor].nombreCorto} - ${t.esfuerzos[p.esfuerzo]}`;
  const version = actividadDeVersion(actividad, entrega.version);
  const costo = (p: PrecisionIA) =>
    esPlataforma(actividad) ? creditosPlataforma(version, entrega.respuestas ?? [], p) : sumarCreditos((entrega.imagenes?.length ?? 0) * creditosPorPagina(p));
  const reevaluable =
    actividad.rubricaConfirmada && entrega.estado !== "sin_entregar" && !evaluandoAhora(entrega.evaluandoDesde) && (esPlataforma(actividad) ? Boolean(entrega.respuestas) : Boolean(entrega.imagenes?.length));
  const opciones = puntosSuperiores(usado).map((e) => {
    const c = costo(e.precision);
    return { clave: e.clave, nombre: nombreModelo(e.precision), creditos: formato(t.modelosIA.creditos, { n: c.toLocaleString(locale) }) };
  });

  return (
    <>
      <Encabezado
        migas={[
          { texto: t.profesor.comun.panel, href: "/profesor" },
          { texto: `${grupo.materia} · ${grupo.nombre}`, href: `/profesor/grupos/${grupo.id}` },
          { texto: actividad.titulo, href: `/profesor/actividades/${id}` },
        ]}
        titulo={alumno.nombre}
        subtitulo={`${formato(t.profesor.revisionPagina.subtitulo, { m: alumno.matricula, i: i + 1, n: evaluadas.length })}${
          actividad.versiones?.length ? ` · ${formato(t.comun.version, { v: entrega.version ?? "A" })}` : ""
        }`}
      />
      {reevaluable && (
        <ReevaluarEntrega
          key={`${matricula}-${entrega.evaluadaEn ?? ""}`}
          actividadId={id}
          matricula={matricula}
          modelo={nombreModelo(usado)}
          respaldo={Boolean(entrega.modeloEvaluacion?.respaldo)}
          adaptativo={entrega.modeloEvaluacion?.adaptativo}
          opciones={opciones}
        />
      )}
      <RevisionAlumno
        key={`${matricula}-${entrega.evaluadaEn ?? ""}`}
        actividad={actividadDeVersion(actividad, entrega.version)}
        alumno={alumno}
        entregaInicial={entrega}
        grupoTexto={`${grupo.materia} · ${grupo.nombre}`}
        siguienteHref={siguiente ? `/profesor/actividades/${id}/revision/${siguiente.matricula}` : undefined}
      />
    </>
  );
}

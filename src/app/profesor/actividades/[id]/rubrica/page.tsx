import { notFound } from "next/navigation";
import { ConFlujo } from "@/components/flujo-actividad";
import { ElegirPuntaje } from "@/components/elegir-puntaje";
import { PropuestaEvaluacion } from "@/components/propuesta-evaluacion";
import { RubricaEditor } from "@/components/rubrica-editor";
import { BotonLink, Encabezado, Tarjeta } from "@/components/ui";
import { actividadDe, entregasDe, grupoDe } from "@/lib/almacen";
import { datosProfesor } from "@/lib/sesion";
import { textos } from "@/lib/i18n/servidor";
import { listaParaRubrica } from "@/lib/modalidad";

/** Paso 3 del flujo: la propuesta de evaluación y la rúbrica, para revisarla y confirmarla. */
export default async function Rubrica({ params }: PageProps<"/profesor/actividades/[id]/rubrica">) {
  const { id } = await params;
  const { db } = await datosProfesor();
  const actividad = actividadDe(db, id);
  if (!actividad) notFound();
  const grupo = grupoDe(db, actividad.grupoId)!;
  const { t } = await textos();
  const tr = t.profesor.rubrica;
  // La rúbrica existe cuando los reactivos ya tienen respuesta (los generados en el paso 1 llegan sin
  // ella) o cuando la actividad no requiere solución.
  const conSolucion = listaParaRubrica(actividad);
  const recibidas = entregasDe(db, id).filter((e) => e.estado !== "sin_entregar");
  const evaluadas = recibidas.filter((e) => e.resultados.length > 0).length;

  return (
    <>
      <Encabezado
        migas={[
          { texto: t.profesor.comun.panel, href: "/profesor" },
          { texto: `${grupo.materia} · ${grupo.nombre}`, href: `/profesor/grupos/${grupo.id}` },
        ]}
        titulo={actividad.titulo}
        acciones={
          <>
            {!actividad.sinSolucion && (
              <BotonLink href={`/profesor/actividades/${id}/solucion`} variante="secundario">
                {tr.verSolucion}
              </BotonLink>
            )}
            {actividad.rubricaConfirmada && <BotonLink href={`/profesor/actividades/${id}/entregas`} variante="paso">{tr.siguiente}</BotonLink>}
          </>
        }
      />
      <ConFlujo vista={3} db={db} actividad={actividad}>
        {!conSolucion ? (
          <Tarjeta className="mx-auto max-w-2xl">
            <h2 className="text-lg font-semibold">{tr.primero}</h2>
            <p className="mt-2 text-sm text-slate-600">
              {tr.primeroTexto}
            </p>
            <BotonLink href={`/profesor/actividades/${id}/solucion`} className="mt-4">
              {tr.irSolucion}
            </BotonLink>
          </Tarjeta>
        ) : (
          <div className="space-y-6">
            <ElegirPuntaje actividadId={id} sinPuntajeInicial={!!actividad.sinPuntaje} />
            <RubricaEditor
              // Al confirmar desde la propuesta, el editor se vuelve a montar con el estado nuevo.
              key={actividad.rubricaConfirmada ? "confirmada" : "pendiente"}
              actividadId={id}
              reactivosIniciales={actividad.reactivos}
              confirmadaInicial={!!actividad.rubricaConfirmada}
              sinPuntaje={!!actividad.sinPuntaje}
              criteriosIniciales={actividad.criterios ?? []}
              recomendacionesIniciales={actividad.recomendaciones ?? []}
              instruccionesIniciales={actividad.instrucciones ?? ""}
              evaluadas={evaluadas}
              conEntregas={recibidas.length > 0}
            >
              {/* La rúbrica se ve aquí; la línea de mejoras con IA queda arriba y el ajuste a mano, plegado abajo. */}
              <PropuestaEvaluacion actividad={actividad} />
            </RubricaEditor>
          </div>
        )}
      </ConFlujo>
    </>
  );
}

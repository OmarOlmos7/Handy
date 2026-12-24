import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TablaCuaderno } from "@/components/tabla-cuaderno";
import { Tarjeta } from "@/components/ui";
import { grupoDe, leer } from "@/lib/almacen";
import { columnasDeProyectos } from "@/lib/proyectos";
import { cuadernoCurso } from "@/lib/cuaderno";
import { PlanEvaluacionCurso } from "@/components/plan-evaluacion";
import { conPeriodos, cuadernoConPeriodos, cuadernosPorPeriodo, notaFinalCurso, notaPorPeriodos } from "@/lib/periodos-evaluacion";
import { fechaCorta } from "@/lib/asesorias-vista";
import { autoestudioGrupo, autoestudioPorTipo, notaConAutoestudio, resumenAutoestudio } from "@/lib/autoestudio";
import { datosProfesor } from "@/lib/sesion";
import { textos } from "@/lib/i18n/servidor";
import { formato } from "@/lib/i18n/idiomas";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await textos();
  return { title: t.profesor.cuaderno.titulo };
}

/** Bitácora de calificaciones del curso: ver resultados y corregir notas. */
export default async function CuadernoCurso({ params }: PageProps<"/profesor/grupos/[id]/cuaderno">) {
  const { id } = await params;
  const { db } = await datosProfesor();
  const grupo = grupoDe(db, id);
  if (!grupo) notFound();
  const actividades = db.actividades.filter((a) => a.grupoId === id);
  const ids = new Set(actividades.map((a) => a.id));
  const { t, locale } = await textos();
  const tc = t.profesor.comun;
  const tq = t.profesor.cuaderno;
  // Los proyectos del curso entran como columnas (promedio ponderado de sus etapas cerradas).
  const deProyectos = columnasDeProyectos(
    (db.proyectos ?? []).filter((p) => p.grupoId === grupo.id),
    (await leer()).evaluacionesProyecto ?? [],
    grupo.alumnos,
    t.proyecto.chip,
  );
  const todas = [...actividades, ...deProyectos.actividades];
  const entregasCurso = [...db.entregas.filter((e) => ids.has(e.actividadId)), ...deProyectos.entregas];
  const cuaderno = cuadernoCurso(grupo, todas, entregasCurso, t.profesor.calculo.sinEtiqueta);
  const plan = grupo.planEvaluacion;
  // Con periodos de evaluación: un cuaderno por periodo y la nota final sale de la de cada periodo.
  const porPeriodo = cuadernosPorPeriodo(grupo, todas, entregasCurso, cuaderno, t.profesor.calculo.sinEtiqueta);
  const nf = notaFinalCurso(grupo, cuaderno, porPeriodo);
  const tpe = t.periodos;
  const nombrePeriodo = (i: number) => formato(tpe.periodo, { n: i + 1 });
  const notasPeriodo = conPeriodos(grupo) ? notaPorPeriodos(porPeriodo, grupo.periodos!, plan).periodos : [];
  const periodosTabla = conPeriodos(grupo)
    ? grupo.periodos!.map((p, i) => ({
        nombre: nombrePeriodo(i),
        rango: `${fechaCorta(p.inicio, locale)} – ${fechaCorta(p.fin, locale)}`,
        porcentaje: p.porcentaje,
        grupos: porPeriodo[i].grupos,
        notas: notasPeriodo[i].porAlumno,
        notaGrupo: notasPeriodo[i].promedioGrupo,
      }))
    : undefined;
  const tp = tq.plan;
  // Actividades autoasignadas por los alumnos: su promedio por alumno y su peso en la nota final.
  const autoactividades = (db.autoactividades ?? []).filter((a) => a.grupoId === grupo.id);
  const peso = grupo.pesoAutoestudio ?? 0;
  const auto = Object.fromEntries(grupo.alumnos.map((al) => [al.matricula, resumenAutoestudio(autoactividades, grupo.id, al.matricula)]));
  // Promedio y número de terminadas por tipo de autoasignada (los 5 tipos) y del grupo.
  const autoTipos = Object.fromEntries(
    grupo.alumnos.map((al) => [
      al.matricula,
      { porTipo: autoestudioPorTipo(autoactividades, grupo.id, al.matricula), global: { promedio: auto[al.matricula].promedio, hechas: auto[al.matricula].completadas } },
    ]),
  );
  const autoDelGrupo = autoestudioGrupo(Object.values(autoTipos));
  const base = (m: string) => (nf ? (nf.porAlumno.get(m) ?? null) : (cuaderno.filas.find((f) => f.matricula === m)?.promedio ?? null));
  const finales = Object.fromEntries(grupo.alumnos.map((al) => [al.matricula, notaConAutoestudio(base(al.matricula), auto[al.matricula].promedio, peso, cuaderno.escala)]));
  const valoresFinales = Object.values(finales).filter((v): v is number => v !== null);
  const promedioFinal = valoresFinales.length ? Math.round((valoresFinales.reduce((s, v) => s + v, 0) / valoresFinales.length) * 10) / 10 : null;
  const final = nf || peso > 0 ? { porAlumno: finales, promedioGrupo: peso > 0 ? promedioFinal : (nf?.promedioGrupo ?? null) } : undefined;
  const etiquetas = [...new Set([...actividades, ...deProyectos.actividades].map((a) => a.etiqueta?.trim()).filter((e): e is string => !!e))].sort((a, b) => a.localeCompare(b, "es"));
  const nombreTipo = (e: string) => e || t.profesor.calculo.sinEtiqueta;

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
        <nav className="mb-1 flex flex-wrap gap-1 text-sm text-slate-500" aria-label={tc.ruta}>
          <Link href="/profesor" className="hover:text-tinta-700">
            {tc.panel}
          </Link>
          <span>/</span>
          <Link href={`/profesor/grupos/${grupo.id}`} className="hover:text-tinta-700">
            {grupo.materia} · {grupo.nombre}
          </Link>
        </nav>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{tq.titulo}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {formato(tq.resumen, {
            a: formato(actividades.length === 1 ? tc.actividad1 : tc.actividadN, { n: actividades.length }),
            b: formato(grupo.alumnos.length === 1 ? tc.alumno1 : tc.alumnoN, { n: grupo.alumnos.length }),
            e: cuaderno.escala,
          })}
        </p>
        </div>
        <div className="shrink-0">
          <PlanEvaluacionCurso grupoId={grupo.id} plan={plan} etiquetas={etiquetas} periodos={grupo.periodos} locale={locale} />
        </div>
      </div>
      {(plan || periodosTabla) && nf && (
        <div className="mb-4 rounded-xl bg-tinta-50 px-4 py-3 text-sm text-tinta-900 ring-1 ring-tinta-100">
          {periodosTabla && (
            <p>
              <span className="font-semibold">📆 {tpe.cuaderno.resumen}:</span> {periodosTabla.map((p) => `${p.nombre} ${p.porcentaje} %`).join(" · ")}
            </p>
          )}
          {plan && (
            <p className={periodosTabla ? "mt-1" : ""}>
              <span className="font-semibold">{tp.titulo}:</span> {plan.pesos.map((p) => `${nombreTipo(p.etiqueta)} ${p.porcentaje} %`).join(" · ")}
            </p>
          )}
          {periodosTabla && nf.ponderacionActual < 100 && <p className="mt-1 text-xs text-tinta-800">{formato(tpe.cuaderno.parcial, { n: nf.ponderacionActual })}</p>}
          {!periodosTabla && nf.sinCalificar.length > 0 && (
            <p className="mt-1 text-xs text-tinta-800">
              {formato(tp.parcial, { n: nf.ponderacionActual, tipos: nf.sinCalificar.map(nombreTipo).join(", ") })}
            </p>
          )}
        </div>
      )}
      {grupo.alumnos.length === 0 || actividades.length === 0 ? (
        <Tarjeta className="text-sm text-slate-600">
          {tq.vacio}
        </Tarjeta>
      ) : (
        <TablaCuaderno
          cuaderno={cuaderno}
          info={{ materia: grupo.materia, grupo: grupo.nombre, ciclo: grupo.ciclo }}
          plan={plan}
          final={final}
          periodos={periodosTabla}
          exportar={periodosTabla ? cuadernoConPeriodos(cuaderno, porPeriodo, (i) => formato(tpe.corto, { n: i + 1 })) : undefined}
          autoestudio={{
            grupoId: grupo.id,
            peso,
            porAlumno: Object.fromEntries(
              Object.entries(auto).map(([m, r]) => [m, { promedio: r.promedio, total: r.total, completadas: r.completadas, alertas: r.alertas, porTipo: autoTipos[m].porTipo }]),
            ),
            grupo: autoDelGrupo,
          }}
        />
      )}
    </>
  );
}

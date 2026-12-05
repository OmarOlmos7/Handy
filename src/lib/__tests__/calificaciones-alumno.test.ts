import { describe, expect, it } from "vitest";
import { calificacionCurso, cuadernoCompletoAlumno, promedioGeneral } from "../calificaciones-alumno";
import type { Actividad, Entrega, Grupo } from "../tipos";

const ahora = new Date("2026-11-20T12:00:00Z");

function actividad(id: string, extra: Partial<Actividad> = {}): Actividad {
  return {
    id,
    grupoId: "g",
    titulo: id,
    fechaAplicacion: "2026-11-10",
    escala: 10,
    reactivos: [{ numero: 1, tipo: "desarrollo", enunciado: "", respuesta: "", puntos: 10, pagina: 1 }],
    ...extra,
  } as Actividad;
}

function entrega(actividadId: string, puntos: number, matricula = "A0"): Entrega {
  return {
    actividadId,
    matricula,
    estado: "aprobada",
    paginasRecibidas: 1,
    resultados: [{ numero: 1, puntosObtenidos: puntos, respuestaLeida: "", confianza: "alta", comentario: "" }],
    positivos: [],
    mejoras: [],
  } as Entrega;
}

const grupo = (extra: Partial<Grupo> = {}): Grupo => ({ id: "g", materia: "Física", nombre: "3B", ciclo: "", alumnos: [{ matricula: "A0", nombre: "Ana" }], ...extra }) as Grupo;
const textos = { sinEtiqueta: "Sin tipo", proyecto: "Proyecto" };

describe("resumen de calificaciones del alumno", () => {
  const acts = [actividad("t1", { etiqueta: "Tareas" }), actividad("t2", { etiqueta: "Tareas" }), actividad("e1", { etiqueta: "Examen" })];
  const ents = [entrega("t1", 10), entrega("t2", 8), entrega("e1", 6)];

  it("agrupa por tipo y usa el plan de evaluación del curso para la final", () => {
    const g = grupo({ planEvaluacion: { pesos: [{ etiqueta: "Tareas", porcentaje: 40 }, { etiqueta: "Examen", porcentaje: 60 }], actualizadoEn: "" } } as Partial<Grupo>);
    const { cuaderno, autoestudio } = cuadernoCompletoAlumno({ actividades: acts, entregas: ents }, g, "A0", textos, ahora);
    const c = calificacionCurso(g, cuaderno, autoestudio);
    const tareas = c.tipos.find((x) => x.etiqueta === "Tareas")!;
    expect(tareas).toMatchObject({ peso: 40, promedio: 9, actividades: 2 });
    expect(c.tipos.find((x) => x.etiqueta === "Examen")).toMatchObject({ peso: 60, promedio: 6 });
    expect(c.final).toBe(7.2);
    expect(c.conPlan).toBe(true);
    expect(c.escala).toBe(10);
  });

  it("sin plan, la final es el promedio de todas sus actividades", () => {
    const g = grupo();
    const { cuaderno, autoestudio } = cuadernoCompletoAlumno({ actividades: acts, entregas: ents }, g, "A0", textos, ahora);
    const c = calificacionCurso(g, cuaderno, autoestudio);
    expect(c.conPlan).toBe(false);
    expect(c.tipos.every((x) => x.peso === undefined)).toBe(true);
    expect(c.final).toBe(8);
    expect(c.autoestudio).toBeUndefined();
  });

  it("promedia cursos con escalas distintas en la misma escala", () => {
    expect(promedioGeneral([{ final: 8, escala: 10 }, { final: 9, escala: 10 }])).toEqual({ promedio: 8.5, escala: 10, cursos: 2 });
    expect(promedioGeneral([{ final: 8, escala: 10 }, { final: 90, escala: 100 }, { final: null, escala: 100 }])).toEqual({ promedio: 85, escala: 100, cursos: 2 });
    expect(promedioGeneral([{ final: null, escala: 10 }]).promedio).toBeNull();
  });
});

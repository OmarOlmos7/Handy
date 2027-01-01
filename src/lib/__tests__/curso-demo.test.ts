import { describe, expect, it } from "vitest";
import { agregarCursoDemo, armarCursoDemo, cursoDemoDe, quitarCursoDemo, NOMBRE_CURSO_DEMO } from "../curso-demo";
import { sumaPesos } from "../proyectos";
import { quitarGrupo } from "../cuentas-admin";
import type { BaseDeDatos } from "../tipos";

const ahora = new Date("2027-01-15T18:00:00Z");

function baseVacia(): BaseDeDatos {
  return { version: 3, profesores: [], cuentasAlumno: [], sesiones: [], grupos: [], actividades: [], entregas: [], movimientos: [] };
}

describe("Curso Demo 01", () => {
  const c = armarCursoDemo("p-1", ahora, "abc", []);

  it("se llama Curso Demo 01, tiene asignatura enlazada y alumnos sin correo", () => {
    expect(c.grupo.nombre).toBe(NOMBRE_CURSO_DEMO);
    expect(c.grupo.demo).toBe(true);
    expect(c.grupo.asignaturaId).toBe(c.asignatura.id);
    expect(c.grupo.alumnos).toHaveLength(10);
    expect(c.grupo.alumnos.every((a) => a.correo === "")).toBe(true);
    expect(c.grupo.planEvaluacion!.pesos.reduce((s, p) => s + p.porcentaje, 0)).toBe(100);
    expect(c.grupo.periodos!.reduce((s, p) => s + p.porcentaje, 0)).toBe(100);
  });

  it("trae actividades de cada formato y tipo con temario válido", () => {
    expect(new Set(c.actividades.map((a) => a.formato))).toEqual(new Set(["plataforma", "manuscrita"]));
    expect(new Set(c.actividades.map((a) => a.etiqueta))).toEqual(new Set(["Quiz", "Actividad", "Tarea", "Ensayo", "Examen"]));
    const unidades = c.asignatura.unidades.map((u) => u.nombre);
    for (const a of c.actividades) {
      expect(a.demo).toBe(true);
      expect(unidades).toContain(a.temario!.unidad);
    }
    expect(c.actividades.some((a) => a.temario?.certificacion)).toBe(true);
  });

  it("las entregas en plataforma se calificaron por código con la clave", () => {
    const quiz = c.actividades.find((a) => a.id.endsWith("diagnostico"))!;
    const es = c.entregas.filter((e) => e.actividadId === quiz.id);
    expect(es).toHaveLength(10);
    const total = quiz.reactivos.reduce((s, r) => s + r.puntos, 0);
    const notas = es.map((e) => e.resultados.reduce((s, r) => s + r.puntosObtenidos, 0));
    expect(Math.max(...notas)).toBeGreaterThan(0);
    expect(Math.max(...notas)).toBeLessThanOrEqual(total);
    expect(new Set(notas).size).toBeGreaterThan(1);
  });

  it("en los quizzes, la mejor nota de cada reactivo llega a sus puntos (la clave se reconoce)", () => {
    for (const quiz of c.actividades.filter((a) => a.formato === "plataforma")) {
      const es = c.entregas.filter((e) => e.actividadId === quiz.id);
      for (const r of quiz.reactivos) {
        const mejor = Math.max(...es.map((e) => e.resultados.find((x) => x.numero === r.numero)!.puntosObtenidos));
        expect(mejor, `${quiz.titulo} #${r.numero}`).toBe(r.puntos);
      }
    }
  });

  it("todas las fechas y horas son válidas", () => {
    const texto = JSON.stringify(c);
    for (const m of texto.matchAll(/"(\d{4}-\d{2}-\d{2}(?:T[^"]+)?)"/g)) expect(Number.isNaN(new Date(m[1]).getTime()), m[1]).toBe(false);
  });

  it("cada entrega es de una actividad y un alumno del curso", () => {
    const ids = new Set(c.actividades.map((a) => a.id));
    const mats = new Set(c.grupo.alumnos.map((a) => a.matricula));
    for (const e of c.entregas) {
      expect(ids.has(e.actividadId)).toBe(true);
      expect(mats.has(e.matricula)).toBe(true);
    }
  });

  it("el proyecto suma 100 % y sus equipos cubren a todos los alumnos", () => {
    expect(sumaPesos(c.proyecto.etapas)).toBe(100);
    for (const e of c.proyecto.etapas) expect(e.criterios.reduce((s, x) => s + x.porcentaje, 0)).toBe(100);
    expect(c.proyecto.equipos.flatMap((e) => e.matriculas).sort()).toEqual(c.grupo.alumnos.map((a) => a.matricula).sort());
  });

  it("la asistencia solo cae en días de clase anteriores a hoy", () => {
    expect(c.asistencias.length).toBeGreaterThan(5);
    for (const a of c.asistencias) {
      expect([1, 3, 5]).toContain(new Date(`${a.fecha}T12:00:00Z`).getUTCDay());
      expect(a.fecha < "2027-01-15").toBe(true);
    }
  });

  it("se agrega una sola vez y se quita por completo", () => {
    const db = baseVacia();
    const id = agregarCursoDemo(db, "p-1", ahora);
    expect(agregarCursoDemo(db, "p-1", ahora)).toBe(id);
    expect(db.grupos.filter((g) => g.demo)).toHaveLength(1);
    expect(db.agendas![0].bloques.some((b) => b.tipo === "asesoria")).toBe(true);
    // Otro profesor tiene su propio curso demo, con otro código.
    const otro = agregarCursoDemo(db, "p-2", ahora);
    expect(otro).not.toBe(id);
    expect(db.grupos[0].codigo).not.toBe(db.grupos[1].codigo);

    const carpetas = quitarCursoDemo(db, "p-1");
    expect(carpetas).toContain(`grupos/${id}`);
    expect(cursoDemoDe(db, "p-1")).toBeUndefined();
    expect(db.actividades.every((a) => a.grupoId === otro)).toBe(true);
    expect(db.entregas.every((e) => e.actividadId.startsWith(otro))).toBe(true);
    expect((db.avisos ?? []).every((a) => a.grupoId === otro)).toBe(true);
    expect((db.asignaturas ?? []).every((a) => a.profesorId === "p-2")).toBe(true);
    expect(db.agendas!.find((a) => a.profesorId === "p-1")!.bloques.some((b) => b.grupoId === id)).toBe(false);
  });

  it("borrar el curso desde el engrane o la baja del admin quita también lo de ejemplo", () => {
    const db = baseVacia();
    const id = agregarCursoDemo(db, "p-1", ahora);
    quitarGrupo(db, id);
    expect(db.grupos).toHaveLength(0);
    expect(db.logros ?? []).toHaveLength(0);
    expect(db.accesos ?? []).toHaveLength(0);
    expect(db.eventosCalendario ?? []).toHaveLength(0);
    expect(db.planner ?? []).toHaveLength(0);
  });
});

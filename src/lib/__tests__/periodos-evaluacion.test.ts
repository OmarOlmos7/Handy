import { describe, expect, it } from "vitest";
import { cuadernoCurso } from "../cuaderno";
import {
  agruparPorPeriodo,
  cuadernoConPeriodos,
  cuadernosPorPeriodo,
  dividirFechas,
  ErrorPeriodos,
  leerPeriodos,
  leerPorcentajesPeriodos,
  notaFinalCurso,
  notaPorPeriodos,
  periodoActual,
  periodoDeFecha,
  repartoIgual,
} from "../periodos-evaluacion";
import type { Actividad, Entrega, Grupo, PeriodoEvaluacion } from "../tipos";

const act = (id: string, fecha: string, etiqueta: string): Actividad => ({
  id,
  grupoId: "g",
  titulo: id,
  descripcion: "",
  fechaAplicacion: fecha,
  paginas: 1,
  estado: "publicada",
  etiqueta,
  escala: 10,
  reactivos: [{ numero: 1, tipo: "desarrollo", enunciado: "", respuesta: "", puntos: 10, tema: "T", habilidad: "H", pagina: 1 }],
});

const ent = (actividadId: string, matricula: string, puntos: number): Entrega => ({
  actividadId,
  matricula,
  estado: "evaluada",
  paginasRecibidas: 1,
  resultados: [{ numero: 1, puntosObtenidos: puntos, respuestaLeida: "", confianza: "alta", comentario: "" }],
  positivos: [],
  mejoras: [],
});

const periodos: PeriodoEvaluacion[] = [
  { inicio: "2026-08-10", fin: "2026-09-30", porcentaje: 30 },
  { inicio: "2026-10-01", fin: "2026-11-15", porcentaje: 30 },
  { inicio: "2026-11-16", fin: "2026-12-15", porcentaje: 40 },
];

const grupo: Grupo = {
  id: "g",
  nombre: "3° B",
  materia: "Física",
  ciclo: "2026-2027",
  alumnos: [
    { matricula: "A1", nombre: "Ana", correo: "" },
    { matricula: "A2", nombre: "Bruno", correo: "" },
  ],
  periodos,
};

describe("leerPeriodos", () => {
  it("acepta de 1 a 4 periodos en orden y reparte el 100 % en partes iguales", () => {
    const r = leerPeriodos([
      { inicio: "2026-08-10", fin: "2026-09-30" },
      { inicio: "2026-10-01", fin: "2026-11-15" },
      { inicio: "2026-11-16", fin: "2026-12-15" },
    ]);
    expect(r.map((p) => p.porcentaje)).toEqual([33.3, 33.3, 33.4]);
  });

  it("un periodo sin fechas no divide el curso", () => {
    expect(leerPeriodos([{ inicio: "", fin: "" }])).toEqual([]);
  });

  it("conserva los porcentajes anteriores si no cambia el número de periodos", () => {
    const r = leerPeriodos(
      periodos.map(({ inicio, fin }) => ({ inicio, fin })),
      periodos,
    );
    expect(r.map((p) => p.porcentaje)).toEqual([30, 30, 40]);
  });

  it("rechaza fechas al revés, traslapes y más de 4 periodos", () => {
    const err = (v: unknown) => {
      try {
        leerPeriodos(v);
      } catch (e) {
        return e instanceof ErrorPeriodos ? e.clave : "otro";
      }
      return "ok";
    };
    expect(err([{ inicio: "2026-09-30", fin: "2026-08-10" }])).toBe("fechas");
    expect(
      err([
        { inicio: "2026-08-10", fin: "2026-09-30" },
        { inicio: "2026-09-30", fin: "2026-10-30" },
      ]),
    ).toBe("orden");
    expect(err(Array.from({ length: 5 }, () => ({ inicio: "2026-01-01", fin: "2026-01-02" })))).toBe("numero");
    expect(err([{ inicio: "2026-08-10", fin: "" }, { inicio: "2026-10-01", fin: "2026-11-15" }])).toBe("fechas");
  });
});

describe("porcentajes de periodos", () => {
  it("reparto igual suma 100", () => {
    expect(repartoIgual(4)).toEqual([25, 25, 25, 25]);
    expect(repartoIgual(3).reduce((s, x) => s + x, 0)).toBeCloseTo(100);
  });
  it("los escritos a mano deben sumar 100", () => {
    expect(leerPorcentajesPeriodos(["20", "30", "50"], 3)).toEqual([20, 30, 50]);
    expect(() => leerPorcentajesPeriodos([20, 30, 40], 3)).toThrow(ErrorPeriodos);
    expect(() => leerPorcentajesPeriodos([0, 50, 50], 3)).toThrow(ErrorPeriodos);
  });
});

describe("periodo de una actividad", () => {
  it("va al periodo de su fecha de entrega; entre periodos, al siguiente; después del último, al último", () => {
    expect(periodoDeFecha(periodos, "2026-08-01")).toBe(0);
    expect(periodoDeFecha(periodos, "2026-09-30")).toBe(0);
    expect(periodoDeFecha(periodos, "2026-10-01")).toBe(1);
    expect(periodoDeFecha(periodos, "2026-12-20")).toBe(2);
    expect(periodoDeFecha(periodos, "")).toBe(0);
  });
  it("reparte las actividades y sabe cuál periodo va hoy", () => {
    const listas = agruparPorPeriodo(periodos, [act("a", "2026-09-01", "Tarea"), act("b", "2026-10-20", "Tarea"), act("c", "2026-12-01", "Examen")]);
    expect(listas.map((l) => l.map((a) => a.id))).toEqual([["a"], ["b"], ["c"]]);
    expect(periodoActual(periodos, "2026-10-20")).toBe(1);
    expect(periodoActual(periodos, "2027-01-20")).toBe(-1);
  });
  it("propone fechas seguidas que cubren el curso", () => {
    const f = dividirFechas("2026-01-01", "2026-04-30", 2);
    expect(f[0].inicio).toBe("2026-01-01");
    expect(f[1].fin).toBe("2026-04-30");
    expect(f[1].inicio > f[0].fin).toBe(true);
    expect(dividirFechas(undefined, undefined, 2)).toEqual([
      { inicio: "", fin: "" },
      { inicio: "", fin: "" },
    ]);
  });
});

describe("nota por periodos", () => {
  const actividades = [act("t1", "2026-09-01", "Tarea"), act("e1", "2026-09-20", "Examen"), act("t2", "2026-10-20", "Tarea"), act("e3", "2026-12-01", "Examen")];
  const entregas = [
    ent("t1", "A1", 10),
    ent("e1", "A1", 8),
    ent("t2", "A1", 6),
    ent("e3", "A1", 9),
    ent("t1", "A2", 5),
    ent("e1", "A2", 5),
    // A2 no entregó t2 (0) y no tiene e3 → 0
  ];
  const general = cuadernoCurso(grupo, actividades, entregas);
  const porPeriodo = cuadernosPorPeriodo(grupo, actividades, entregas, general);

  it("arma un cuaderno por periodo con la escala del curso", () => {
    expect(porPeriodo.map((c) => c.grupos.flatMap((g) => g.columnas.map((x) => x.id)))).toEqual([["e1", "t1"], ["t2"], ["e3"]]);
    expect(porPeriodo.every((c) => c.escala === general.escala)).toBe(true);
  });

  it("sin plan: la nota del periodo es su promedio y la final suma por porcentaje", () => {
    const r = notaPorPeriodos(porPeriodo, periodos);
    expect(r.periodos.map((p) => p.porAlumno.A1)).toEqual([9, 6, 9]);
    // 9×0.3 + 6×0.3 + 9×0.4 = 8.1
    expect(r.final.porAlumno.get("A1")).toBe(8.1);
    // A2: 5×0.3 + 0×0.3 + 0×0.4 = 1.5
    expect(r.final.porAlumno.get("A2")).toBe(1.5);
    expect(r.final.ponderacionActual).toBe(100);
  });

  it("con plan: cada periodo pondera sus tipos y un periodo sin calificar aporta 0", () => {
    const plan = { pesos: [{ etiqueta: "Tarea", porcentaje: 40 }, { etiqueta: "Examen", porcentaje: 60 }], actualizadoEn: "" };
    const sinE3 = entregas.filter((e) => e.actividadId !== "e3");
    const g = cuadernoCurso(grupo, actividades, sinE3);
    const pp = cuadernosPorPeriodo(grupo, actividades, sinE3, g);
    const r = notaPorPeriodos(pp, periodos, plan);
    // P1: 10×0.4 + 8×0.6 = 8.8; P2: solo tareas 6×0.4 = 2.4 (Examen sin calificar aporta 0); P3 sin calificar.
    expect(r.periodos.map((p) => p.porAlumno.A1)).toEqual([8.8, 2.4, null]);
    expect(r.periodos.map((p) => p.ponderacionActual)).toEqual([100, 40, 0]);
    // 8.8×0.3 + 2.4×0.3 = 3.36 → 3.4
    expect(r.final.porAlumno.get("A1")).toBe(3.4);
    expect(r.final.ponderacionActual).toBe(42);
    expect(notaFinalCurso({ ...grupo, planEvaluacion: plan }, g, pp)?.porAlumno.get("A1")).toBe(3.4);
  });

  it("sin periodos, la nota final es la del plan (o ninguna)", () => {
    const sinP = { ...grupo, periodos: undefined };
    expect(cuadernosPorPeriodo(sinP, actividades, entregas, general)).toEqual([]);
    expect(notaFinalCurso(sinP, general, [])).toBeUndefined();
  });

  it("para descargar, los tipos llevan el nombre del periodo", () => {
    const c = cuadernoConPeriodos(general, porPeriodo, (i) => `P${i + 1}`);
    expect(c.grupos.map((g) => g.etiqueta)).toEqual(["P1 · Examen", "P1 · Tarea", "P2 · Tarea", "P3 · Examen"]);
  });
});

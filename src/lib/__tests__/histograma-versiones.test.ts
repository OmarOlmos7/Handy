import { describe, expect, it } from "vitest";
import { histogramaVersiones } from "../histograma-versiones";
import type { Actividad, Entrega, ResultadoReactivo } from "../tipos";

const res = (numero: number, puntos: number): ResultadoReactivo => ({ numero, puntosObtenidos: puntos, respuestaLeida: "", confianza: "alta", comentario: "" }) as ResultadoReactivo;
const actividad = {
  id: "a1",
  escala: 100,
  reactivos: [1, 2, 3, 4].map((numero) => ({ numero, tipo: "numerica", enunciado: "", respuesta: "", puntos: 25, tema: "", habilidad: "", pagina: 1 })),
  versiones: [{ letra: "B", reactivos: [] }, { letra: "C", reactivos: [] }],
} as unknown as Actividad;
const entrega = (matricula: string, version: string | undefined, puntos: number[], previos: { version?: string; puntos: number[] }[] = []): Entrega =>
  ({
    actividadId: "a1",
    matricula,
    estado: "evaluada",
    version,
    resultados: puntos.map((p, i) => res(i + 1, p)),
    intentosPrevios: previos.map((p) => ({ version: p.version, respuestas: [], resultados: p.puntos.map((x, i) => res(i + 1, x)) })),
    positivos: [],
    mejoras: [],
  }) as unknown as Entrega;

describe("histograma de calificaciones por versión", () => {
  const entregas = [
    entrega("1", undefined, [25, 25, 25, 25]), // 100, A
    entrega("2", "B", [25, 25, 0, 0]), // 50, B
    entrega("3", "C", [25, 25, 25, 0], [{ version: "B", puntos: [25, 0, 0, 0] }]), // 75 C; antes 25 B
  ];

  it("final: una calificación por alumno, en el tramo y versión que le tocan", () => {
    const h = histogramaVersiones(actividad, entregas, "final");
    expect(h.letras).toEqual(["A", "B", "C"]);
    expect(h.tramos).toHaveLength(10);
    expect(h.tramos[9].porVersion.A).toBe(1); // 100 cae en el último tramo
    expect(h.tramos[5].porVersion.B).toBe(1);
    expect(h.tramos[7].porVersion.C).toBe(1);
    expect(h.tramos.reduce((s, t) => s + t.total, 0)).toBe(3);
    expect(h.maximo).toBe(1);
  });

  it("todos: cada intento cuenta en la versión que contestó", () => {
    const h = histogramaVersiones(actividad, entregas, "todos");
    expect(h.tramos[2].porVersion.B).toBe(1);
    expect(h.resumen.find((r) => r.letra === "B")).toEqual({ letra: "B", resultados: 2, promedio: 38 });
  });
});

import { describe, expect, it } from "vitest";
import { GUIA_DESDE, PASOS_ALUMNO, PASOS_PROFESOR, guiaActiva, pasosDeEtapa, tramosNegritas } from "../guia";

describe("guía de primer ingreso", () => {
  it("sale sola en cuentas nuevas y respeta lo que eligió el usuario", () => {
    expect(guiaActiva({ creadoEn: `${GUIA_DESDE}T10:00:00.000Z` })).toBe(true);
    expect(guiaActiva({ creadoEn: "2026-11-01T10:00:00.000Z" })).toBe(false);
    expect(guiaActiva({ creadoEn: "2026-11-01T10:00:00.000Z", guiaActiva: true })).toBe(true);
    expect(guiaActiva({ creadoEn: `${GUIA_DESDE}T10:00:00.000Z`, guiaActiva: false })).toBe(false);
  });

  it("el profesor sigue el orden: asignatura, curso, planeación, actividades, proyecto y administración", () => {
    const orden = PASOS_PROFESOR.map((p) => p.id);
    const secuencia = ["asignatura", "curso", "planeacion", "actividad", "proyecto", "al-curso", "administracion", "perfil"];
    expect(secuencia.map((id) => orden.indexOf(id))).toEqual([...secuencia.map((id) => orden.indexOf(id))].sort((a, b) => a - b));
    expect(secuencia.every((id) => orden.includes(id))).toBe(true);
  });

  it("con curso, el panel termina en el paso que entra al curso", () => {
    for (const rol of ["profesor", "alumno"] as const) {
      const panel = pasosDeEtapa(rol, "panel", true);
      expect(panel.at(-1)?.irAlCurso).toBe(true);
      expect(panel.every((p) => p.etapa === "panel")).toBe(true);
      expect(pasosDeEtapa(rol, "curso", true).at(-1)?.id).toBe("fin");
    }
  });

  it("sin curso, todo se explica en el panel y los pasos del curso van al centro", () => {
    const pasos = pasosDeEtapa("profesor", "panel", false);
    expect(pasos.some((p) => p.irAlCurso)).toBe(false);
    expect(pasos.filter((p) => p.etapa === "curso").every((p) => !p.objetivo)).toBe(true);
    expect(pasos.at(-1)?.id).toBe("fin");
  });

  it("ids únicos y negritas bien cerradas", () => {
    for (const pasos of [PASOS_PROFESOR, PASOS_ALUMNO]) {
      expect(new Set(pasos.map((p) => p.id)).size).toBe(pasos.length);
      for (const p of pasos) expect(p.texto.split("**").length % 2).toBe(1);
    }
    expect(tramosNegritas("a **b** c")).toEqual([
      { texto: "a ", negrita: false },
      { texto: "b", negrita: true },
      { texto: " c", negrita: false },
    ]);
  });
});

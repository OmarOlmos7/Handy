import { describe, expect, it } from "vitest";
import { coloresPorMateria } from "../colores";

describe("coloresPorMateria", () => {
  it("respeta el color que eligió el profesor", () => {
    expect(coloresPorMateria([{ grupoId: "g1", materia: "Física", color: "rosa" }]).get("g1")).toBe("rosa");
  });
  it("da colores distintos a materias distintas y el mismo a la misma materia", () => {
    const c = coloresPorMateria([
      { grupoId: "f1", materia: "Física" },
      { grupoId: "m1", materia: "Matemáticas" },
      { grupoId: "q1", materia: "Química" },
      { grupoId: "f2", materia: " física " },
    ]);
    expect(new Set([c.get("f1"), c.get("m1"), c.get("q1")]).size).toBe(3);
    expect(c.get("f2")).toBe(c.get("f1"));
    expect([...c.values()]).not.toContain("gris");
  });
  it("no repite un color elegido mientras haya libres", () => {
    const c = coloresPorMateria([
      { grupoId: "a", materia: "Biología", color: "azul" },
      { grupoId: "b", materia: "Arte" },
    ]);
    expect(c.get("b")).not.toBe("azul");
  });
});

import { describe, expect, it } from "vitest";
import { autoactividadesPendientes, autoactividadesPorUnidad, vistaAutoestudio } from "../autoestudio-vistas";
import type { Autoactividad } from "../tipos";

const auto = (id: string, tema: string, estado: Autoactividad["estado"] = "pendiente", calificacion?: number): Autoactividad => ({
  id,
  alumnoId: "a1",
  grupoId: "g1",
  matricula: "m1",
  tipo: "practica",
  titulo: id,
  tema,
  creadaEn: "2026-12-01T10:00:00Z",
  estado,
  calificacion,
});

const unidades = [
  { nombre: "Límites", temas: [{ nombre: "1.1 Límites laterales", subtemas: ["Continuidad"] }] },
  { nombre: "Derivadas", temas: [{ nombre: "2.1 Regla de la cadena", subtemas: ["Regla del cociente"] }] },
  { nombre: "Integrales", temas: [{ nombre: "3.1 Integral definida", subtemas: [] }] },
];

describe("vistas de autoasignadas", () => {
  it("lee la vista pedida y usa 'tipo' por omisión", () => {
    expect(vistaAutoestudio("unidad")).toBe("unidad");
    expect(vistaAutoestudio("pendientes")).toBe("pendientes");
    expect(vistaAutoestudio("otra")).toBe("tipo");
    expect(vistaAutoestudio(undefined)).toBe("tipo");
  });

  it("agrupa por unidad, deja fuera las vacías y manda al final las que no caen en ninguna", () => {
    const g = autoactividadesPorUnidad(
      [auto("a", "Regla de la cadena", "completada", 80), auto("b", "Continuidad"), auto("c", "Regla del cociente", "completada", 100), auto("d", "Poesía")],
      unidades,
    );
    expect(g.map((x) => x.indice)).toEqual([0, 1, null]);
    expect(g[1]).toMatchObject({ nombre: "Derivadas", terminadas: 2, porHacer: 0, promedio: 90 });
    expect(g[2].lista.map((a) => a.id)).toEqual(["d"]);
  });

  it("pendientes: por hacer y en revisión", () => {
    const l = [auto("a", "x", "completada", 70), auto("b", "x", "evaluando"), auto("c", "x")];
    expect(autoactividadesPendientes(l).map((a) => a.id)).toEqual(["b", "c"]);
  });
});

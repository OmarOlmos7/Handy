import { describe, expect, it } from "vitest";
import { rutaOptimizada } from "../ruta-aprendizaje";

const a = {
  unidades: [
    { nombre: "U1", temas: [{ nombre: "A", subtemas: ["a1", "a2"] }, { nombre: "B", subtemas: ["b1"] }, { nombre: "C", subtemas: ["c1"] }] },
    { nombre: "U2", temas: [{ nombre: "D", subtemas: ["d1"] }, { nombre: "E", subtemas: [] }] },
  ],
};

describe("ruta optimizada", () => {
  it("quita lo dominado, refuerza con subtemas lo bajo y sigue el diagnóstico sin calificaciones", () => {
    const r = rutaOptimizada(a, { U1: "basico", U2: "apoyo" }, { "U1 › A": 92, "U1 › B": 70, "U1 › B › b1": 40, "U1 › C": 50 });
    expect(r.nodos).toEqual(["U1 › B", "U1 › B › b1", "U1 › C", "U1 › C › c1", "U2 › D", "U2 › D › d1", "U2 › E"]);
    expect(r).toMatchObject({ dominados: 1, reforzar: 1, sinCalificar: 2 });
  });

  it("con unidad Avanzado y sin calificaciones la salta; con calificaciones bajas la refuerza", () => {
    const r = rutaOptimizada(a, { U1: "avanzado", U2: "avanzado" }, { "U2 › E": 30 });
    expect(r.nodos).toEqual(["U2 › E"]);
  });
});

import { describe, expect, it } from "vitest";
import { paginasEstimadas } from "../cuadros-hoja";

describe("paginación automática de la hoja", () => {
  it("pocos reactivos cortos caben en una página", () => {
    expect(paginasEstimadas([{ tipo: "verdadero_falso", enunciado: "La Tierra gira." }])).toBe(1);
  });

  it("varios desarrollos ocupan más páginas, con tope de 10", () => {
    const desarrollo = { tipo: "desarrollo" as const, enunciado: "Resuelve el problema.", lineas: 30 };
    expect(paginasEstimadas([desarrollo, desarrollo, desarrollo])).toBeGreaterThanOrEqual(2);
    expect(paginasEstimadas(Array.from({ length: 40 }, () => desarrollo))).toBe(10);
  });
});

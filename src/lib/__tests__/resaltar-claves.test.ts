import { describe, expect, it } from "vitest";
import { palabrasClave, resaltarClaves } from "../alta-reactivos";
import type { Actividad } from "../tipos";

const act = {
  titulo: "Apoyos 2D y 3D",
  criterios: [
    { nombre: "Simbología y ejemplos fotográficos", porcentaje: 25 },
    { nombre: "Fuentes y referencias", porcentaje: 10 },
  ],
  reactivos: [],
} as unknown as Pick<Actividad, "titulo" | "criterios" | "reactivos">;

describe("resaltarClaves", () => {
  const claves = palabrasClave(act);
  it("pone en negritas el verbo inicial y las palabras del título y la rúbrica", () => {
    expect(resaltarClaves("Investigarás en fuentes impresas las opciones de apoyos 2D y 3D.", claves)).toBe(
      "**Investigarás** en **fuentes** impresas las opciones de **apoyos 2D** y **3D**.",
    );
    expect(resaltarClaves("listarás ejemplos comunes en fotografía", claves)).toBe("**listarás ejemplos** comunes en **fotografía**");
    expect(resaltarClaves("Ubicarás las restricciones de cada tipo de apoyo y su simbología", claves)).toBe(
      "**Ubicarás** las restricciones de cada tipo de **apoyo** y su **simbología**",
    );
  });
  it("respeta las negritas del profesor y no toca las fórmulas", () => {
    expect(resaltarClaves("Usa **pluma**.", claves)).toBe("Usa **pluma**.");
    expect(resaltarClaves("Calcula $apoyos + 2D$ con fuentes", claves)).toBe("**Calcula** $apoyos + 2D$ con **fuentes**");
  });
  it("no resalta artículos ni preposiciones al inicio", () => {
    expect(resaltarClaves("La entrega es individual", claves)).toBe("La entrega es **individual**");
  });
});

describe("resaltarClaves en varios renglones", () => {
  it("no junta negritas de un renglón con el siguiente", () => {
    const claves = palabrasClave({ titulo: "Apoyos 2D y 3D", criterios: [], reactivos: [] } as unknown as Pick<Actividad, "titulo" | "criterios" | "reactivos">);
    expect(resaltarClaves("Usa apoyos 3D\nlistarás ejemplos", claves)).toBe("Usa **apoyos 3D**\n**listarás** ejemplos");
  });
});

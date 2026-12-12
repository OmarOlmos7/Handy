import { describe, expect, it } from "vitest";
import { claseTipo, colorTipo } from "../iconos-tipo";
import { cierreEntrega, estadoEnvio } from "../periodo";

describe("fecha de entrega: Activo o Cerrado", () => {
  it("sin cierre propio, cierra al final del día de entrega (centro de México)", () => {
    expect(cierreEntrega({ fechaAplicacion: "2026-12-10" })).toBe("2026-12-11T05:59:00.000Z");
    expect(estadoEnvio({ fechaAplicacion: "2026-12-10" }, new Date("2026-12-11T05:00:00Z"))).toBe("abierto");
    expect(estadoEnvio({ fechaAplicacion: "2026-12-10" }, new Date("2026-12-11T06:00:00Z"))).toBe("cerrado");
  });
  it("el cierre que se fijó en la actividad manda", () => {
    const a = { fechaAplicacion: "2026-12-01", envioHasta: "2026-12-20T18:00:00Z" };
    expect(cierreEntrega(a)).toBe("2026-12-20T18:00:00Z");
    expect(estadoEnvio(a, new Date("2026-12-15T00:00:00Z"))).toBe("abierto");
  });
});

describe("colores por tipo de actividad", () => {
  it("reconoce la clase por la etiqueta", () => {
    expect(claseTipo("Lectura de contenido")).toBe("contenido");
    expect(claseTipo("Ejercicios adicionales")).toBe("ejercicio");
    expect(claseTipo("Actividad en familia")).toBe("actividad");
    expect(claseTipo(undefined)).toBe("otro");
  });
  it("usa los predeterminados de Omar y los propios del profesor", () => {
    expect(colorTipo("Contenido")).toBe("verde");
    expect(colorTipo("Práctica")).toBe("azul");
    expect(colorTipo("Quiz")).toBe("naranja");
    expect(colorTipo("Ejercicios adicionales")).toBe("amarillo");
    expect(colorTipo("Quiz", { quiz: "rosa" })).toBe("rosa");
  });
});
